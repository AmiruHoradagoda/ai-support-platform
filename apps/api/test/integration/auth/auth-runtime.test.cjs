// Test infrastructure stays in the helper; the cases below follow one user's
// lifecycle in order. Every database write is rolled back at the end.
const {
  createTestApp,
  withRollbackDatabase,
  withDatabaseClient,
  sessionCookie: getSessionCookie,
} = require('../../helpers/auth-runtime.cjs');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const request = require('supertest');
const argon2 = require('argon2');
const { TicketsService } = require('../../../src/tickets/tickets.service.ts');

const {
  TicketAccessService,
} = require('../../../src/tickets/ticket-access.service.ts');

const {
  ActivityService,
} = require('../../../src/activity/activity.service.ts');
test(
  'Better Auth runtime lifecycle (rollback-only database)',
  { timeout: 120000 },
  async (suite) => {
    await withRollbackDatabase(async (tx) => {
      const app = await createTestApp(tx);
      try {
        await runAuthLifecycle(suite, app, tx);
      } finally {
        await app.close();
      }
    });
  },
);

async function runAuthLifecycle(suite, app, tx) {
  let ip = 0;
  const send = (method, path, fixedIP) =>
    request(app.getHttpServer())
      [method](path)
      .set('Origin', process.env.FRONTEND_URL)
      .set('X-CSRF-Protection', '1')
      .set('X-Forwarded-For', fixedIP || `198.51.100.${++ip}`);
  const email = `${randomUUID()}@example.invalid`;
  const password = 'ExamplePassword123!';
  let userId;
  let cookie;
  let sessionId;
  let expiry;
  const signIn = () =>
    send('post', '/api/auth/sign-in/email').send({ email, password });

  // 1. Public access and registration
  await suite.test(
    'public root and health endpoints stay accessible',
    async () => {
      await send('get', '/').expect(200).expect('Hello World!');
      await send('get', '/health')
        .expect(200)
        .expect({ status: 'ok', service: 'api' });
      await send('get', '/health/ready')
        .expect(200)
        .expect({ status: 'ok', database: 'connected' });
      await send('get', '/users/me').expect(401);
      await send('post', '/testing/body')
        .send({ message: 'valid' })
        .expect(401);
    },
  );
  await suite.test(
    'invalid registration and password length boundaries',
    async () => {
      for (const body of [
        { name: 'Customer', email: 'invalid', password },
        { email, password },
        { name: 'Customer', email, password: 'x'.repeat(7) },
        { name: 'Customer', email, password: 'x'.repeat(129) },
      ]) {
        const response = await send('post', '/api/auth/sign-up/email').send(
          body,
        );
        assert.equal(response.status, 400);
      }
      for (const length of [8, 128]) {
        await send('post', '/api/auth/sign-up/email')
          .send({
            name: 'Boundary',
            email: `${randomUUID()}@example.invalid`,
            password: 'x'.repeat(length),
          })
          .expect(200);
      }
    },
  );

  await suite.test(
    'registration resists field injection, hashes credentials, creates no session',
    async () => {
      const response = await send('post', '/api/auth/sign-up/email')
        .send({
          name: 'Test Customer',
          email,
          password,
          role: 'ADMIN',
          active: false,
        })
        .expect(200);
      userId = response.body.user.id;
      assert.equal(response.body.token, null);
      assert.equal(response.body.user.role, 'CUSTOMER');
      assert.equal(response.body.user.active, true);
      assert.ok(
        !(response.headers['set-cookie'] || []).some((value) =>
          value.startsWith('ai-support.session_token='),
        ),
      );
      const accounts = await tx.account.findMany({
        where: { userId },
      });
      assert.equal(accounts.length, 1);
      assert.equal(accounts[0].providerId, 'credential');
      assert.equal(accounts[0].accountId, userId);
      assert.match(
        accounts[0].password,
        /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/,
      );
      assert.equal(await argon2.verify(accounts[0].password, password), true);
      assert.equal(await tx.session.count({ where: { userId } }), 0);
      assert.ok(!JSON.stringify(response.body).includes(accounts[0].password));
    },
  );
  await suite.test(
    'duplicate email and wrong/unknown credentials are rejected',
    async () => {
      // Better Auth 1.7.30 uses a generic 200 response with autoSignIn=false
      // to avoid email enumeration. It must not create another user/account.
      const count = await tx.user.count();
      const duplicate = await send('post', '/api/auth/sign-up/email')
        .send({ name: 'Duplicate', email, password })
        .expect(200);
      assert.equal(duplicate.body.token, null);
      assert.equal(await tx.user.count(), count);
      assert.equal(await tx.account.count({ where: { userId } }), 1);
      await send('post', '/api/auth/sign-in/email')
        .send({ email, password: 'IncorrectPassword123!' })
        .expect(401);
      await send('post', '/api/auth/sign-in/email')
        .send({
          email: `${randomUUID()}@example.invalid`,
          password,
        })
        .expect(401);
      assert.equal(await tx.session.count({ where: { userId } }), 0);
    },
  );
  // 2. Login and the safe current-user profile
  await suite.test(
    'login persists a fixed 24h session and sets an HttpOnly SameSite cookie',
    async () => {
      const response = await signIn().expect(200);
      const cookies = response.headers['set-cookie'];
      const sessionCookie = cookies.find((value) =>
        value.startsWith('ai-support.session_token='),
      );
      assert.ok(sessionCookie);
      assert.match(sessionCookie, /HttpOnly/i);
      assert.match(sessionCookie, /SameSite=Lax/i);
      assert.match(sessionCookie, /Path=\//i);
      assert.match(sessionCookie, /Max-Age=86400/i);
      assert.ok(
        !/; Secure/i.test(sessionCookie),
        'HTTP localhost cookie is intentionally not Secure',
      );
      cookie = sessionCookie.split(';')[0];
      const session = await tx.session.findUnique({
        where: { token: response.body.token },
      });
      assert.equal(session.token, response.body.token);
      sessionId = session.id;
      expiry = session.expiresAt;
      assert.ok(Math.abs(expiry - session.createdAt - 86400000) < 2000);
    },
  );
  await suite.test(
    'session lookup and protected profile use the cookie, with no token in profile',
    async () => {
      const session = await send('get', '/api/auth/get-session')
        .set('Cookie', cookie)
        .expect(200);
      assert.equal(session.body.user.id, userId);
      const profile = await send('get', '/users/me')
        .set('Cookie', cookie)
        .expect(200);
      assert.deepEqual(profile.body, {
        id: userId,
        name: 'Test Customer',
        email,
        role: 'CUSTOMER',
        active: true,
      });
      assert.equal(
        (
          await tx.session.findUnique({ where: { id: sessionId } })
        ).expiresAt.getTime(),
        expiry.getTime(),
      );
    },
  );
  await suite.test('RBAC enforces the current database role', async () => {
    const adminPath = '/testing/security/admin';
    const staffPath = '/testing/security/staff';

    // Anonymous user
    await send('get', adminPath).expect(401);

    // Customer
    await send('get', adminPath).set('Cookie', cookie).expect(403);

    await send('get', staffPath).set('Cookie', cookie).expect(403);

    try {
      // Change current role to AGENT
      await tx.user.update({
        where: { id: userId },
        data: { role: 'AGENT' },
      });

      await send('get', staffPath).set('Cookie', cookie).expect(200);

      await send('get', adminPath).set('Cookie', cookie).expect(403);

      // Change current role to ADMIN
      await tx.user.update({
        where: { id: userId },
        data: { role: 'ADMIN' },
      });

      await send('get', adminPath).set('Cookie', cookie).expect(200);

      await send('get', staffPath).set('Cookie', cookie).expect(200);

      // Conflicting security policies
      await send('get', '/testing/security/conflict')
        .set('Cookie', cookie)
        .expect(403);
    } finally {
      // Restore the test user's original role
      await tx.user.update({
        where: { id: userId },
        data: { role: 'CUSTOMER' },
      });
    }
  });

  // 3. Business request validation and authorization
  await suite.test(
    'business JSON parsing and validation work securely',
    async () => {
      const post = (path) =>
        send('post', path).set('Cookie', cookie).set('X-CSRF-Protection', '1');

      await post('/testing/body')
        .send({ message: 'parsed' })
        .expect(201)
        .expect({ message: 'parsed' });

      await post('/testing/body')
        .type('form')
        .send({ message: 'parsed form' })
        .expect(415);

      await post('/testing/body').send({ message: 'x' }).expect(400);

      await post('/testing/body')
        .send({ message: 'valid', extra: true })
        .expect(400);

      await post('/testing/body/failure').send({}).expect(500).expect({
        statusCode: 500,
        message: 'Internal server error',
      });
    },
  );
  await suite.test(
    'profile update cannot elevate role or change account status',
    async () => {
      await send('post', '/api/auth/update-user')
        .set('Cookie', cookie)
        .send({ role: 'ADMIN' })
        .expect(400);
      await send('post', '/api/auth/update-user')
        .set('Cookie', cookie)
        .send({ active: true })
        .expect(400);
      await send('post', '/api/auth/update-user')
        .set('Cookie', cookie)
        .send({ active: false })
        .expect(400);
      const user = await tx.user.findUnique({
        where: { id: userId },
      });
      assert.equal(user.role, 'CUSTOMER');
      assert.equal(user.active, true);
    },
  );
  await suite.test(
    'role checks use current database roles after login',
    async () => {
      for (const role of ['CUSTOMER', 'AGENT', 'ADMIN']) {
        await tx.user.update({ where: { id: userId }, data: { role } });
        await send('get', '/testing/security/admin')
          .set('Cookie', cookie)
          .expect(role === 'ADMIN' ? 200 : 403);
        await send('get', '/testing/security/staff')
          .set('Cookie', cookie)
          .expect(role === 'CUSTOMER' ? 403 : 200);
      }
      await tx.user.update({
        where: { id: userId },
        data: { role: 'CUSTOMER' },
      });
      await send('get', '/testing/security/admin').expect(401);
      await send('get', '/testing/security/conflict').expect(403);
      await send('get', '/testing/security/conflict')
        .set('Cookie', cookie)
        .expect(403);
    },
  );
  await suite.test(
    'untrusted origin is rejected and credentialed CORS is restricted',
    async () => {
      const forbidden = await send('post', '/api/auth/sign-in/email')
        .set('Origin', 'https://untrusted.invalid')
        .send({ email, password });
      assert.equal(forbidden.status, 403);
      assert.notEqual(
        forbidden.headers['access-control-allow-origin'],
        'https://untrusted.invalid',
      );
      const allowed = await send('options', '/api/auth/sign-in/email')
        .set('Access-Control-Request-Method', 'POST')
        .expect(204);
      assert.equal(
        allowed.headers['access-control-allow-origin'],
        process.env.FRONTEND_URL,
      );
      assert.equal(allowed.headers['access-control-allow-credentials'], 'true');
      await send('post', '/api/auth/sign-out')
        .set('Cookie', cookie)
        .set('Sec-Fetch-Site', 'cross-site')
        .set('Origin', 'https://untrusted.invalid')
        .send({})
        .expect(403);
      assert.ok(await tx.session.findUnique({ where: { id: sessionId } }));
    },
  );
  // Browser write protection: run while the customer session is valid.
  await suite.test('business requests enforce CSRF protection', async () => {
    const path = '/testing/body';

    // Start without the default header so each case controls its CSRF input.
    const post = () =>
      send('post', path).set('Cookie', cookie).unset('X-CSRF-Protection');

    // Missing CSRF header
    await post().send({ message: 'valid' }).expect(403);

    // Invalid CSRF header
    await post()
      .set('X-CSRF-Protection', 'invalid')
      .send({ message: 'valid' })
      .expect(403);

    // Untrusted origin
    await post()
      .set('Origin', 'https://untrusted.invalid')
      .set('X-CSRF-Protection', '1')
      .send({ message: 'valid' })
      .expect(403);

    // Missing origin
    await post()
      .unset('Origin')
      .set('X-CSRF-Protection', '1')
      .send({ message: 'valid' })
      .expect(403);

    // Null origin
    await post()
      .set('Origin', 'null')
      .set('X-CSRF-Protection', '1')
      .send({ message: 'valid' })
      .expect(403);

    // Valid origin and header
    await post()
      .set('X-CSRF-Protection', '1')
      .send({ message: 'valid' })
      .expect(201);
  });
  await suite.test(
    'CORS permits only trusted credentialed origins',
    async () => {
      const allowed = await send('options', '/testing/body')
        .set('Access-Control-Request-Method', 'PATCH')
        .set('Access-Control-Request-Headers', 'content-type,x-csrf-protection')
        .expect(204);

      assert.equal(
        allowed.headers['access-control-allow-origin'],
        process.env.FRONTEND_URL,
      );

      assert.equal(allowed.headers['access-control-allow-credentials'], 'true');

      assert.ok(
        allowed.headers['access-control-allow-methods'].includes('PATCH'),
      );

      assert.ok(
        allowed.headers['access-control-allow-headers']
          .toLowerCase()
          .includes('x-csrf-protection'),
      );

      const denied = await send('options', '/testing/body')
        .set('Origin', 'https://untrusted.invalid')
        .set('Access-Control-Request-Method', 'PATCH');

      assert.equal(denied.headers['access-control-allow-origin'], undefined);
    },
  );

  // 4. Customer tickets and staff queue access
  const ticketTag = randomUUID();
  let ownTicketId;
  let secondTicketId;
  let otherTicketId;

  await suite.test('customer can create tickets securely', async () => {
    const create = () =>
      send('post', '/tickets')
        .set('Cookie', cookie)
        .set('X-CSRF-Protection', '1');
    const payload = {
      subject: `Login issue ${ticketTag}`,
      description: 'Unable to access my account.',
    };
    const response = await create().send(payload).expect(201);
    ownTicketId = response.body.id;
    assert.equal(response.body.customerId, userId);
    assert.equal(response.body.status, 'OPEN');
    assert.equal(response.body.priority, 'NORMAL');
    assert.equal(response.body.category, 'UNCATEGORIZED');
    assert.equal(response.body.assignedAgentId, null);

    const activity = await tx.activityLog.findFirst({
      where: {
        ticketId: ownTicketId,
        action: 'TICKET_CREATED',
      },
    });
    assert.ok(activity);
    assert.equal(activity.actorId, userId);
    assert.deepEqual(activity.metadata, {
      status: 'OPEN',
    });

    // Reject ownership and priority manipulation.
    await create()
      .send({ ...payload, customerId: randomUUID() })
      .expect(400);
    await create()
      .send({ ...payload, priority: 'URGENT' })
      .expect(400);
    await create().send({ subject: 'Hi', description: 'Short' }).expect(400);
    await send('post', '/tickets')
      .set('Cookie', cookie)
      .unset('X-CSRF-Protection')
      .send(payload)
      .expect(403);
  });

  await suite.test(
    'customers cannot access other customer tickets',
    async () => {
      const otherCustomer = await tx.user.create({
        data: {
          name: 'Other Customer',
          email: `${randomUUID()}@example.invalid`,
          role: 'CUSTOMER',
        },
      });
      const otherTicket = await tx.ticket.create({
        data: {
          customerId: otherCustomer.id,
          subject: `Payment issue ${ticketTag}`,
          description: 'Another customer problem.',
        },
      });
      otherTicketId = otherTicket.id;

      const ownTicket = await send('get', `/tickets/${ownTicketId}`)
        .set('Cookie', cookie)
        .expect(200);
      assert.equal(ownTicket.body.id, ownTicketId);
      await send('get', `/tickets/${otherTicketId}`)
        .set('Cookie', cookie)
        .expect(404);
      await send('get', `/tickets/${randomUUID()}`)
        .set('Cookie', cookie)
        .expect(404);
      await send('get', '/tickets/invalid-id')
        .set('Cookie', cookie)
        .expect(400);
      const result = await send('get', '/tickets')
        .set('Cookie', cookie)
        .query({ search: otherTicketId })
        .expect(200);
      assert.equal(result.body.meta.total, 0);
      assert.deepEqual(result.body.data, []);
    },
  );

  await suite.test(
    'ticket filtering and pagination respect ownership',
    async () => {
      const secondTicket = await tx.ticket.create({
        data: {
          customerId: userId,
          subject: `Account issue ${ticketTag}`,
          description: 'Account requires assistance.',
          priority: 'HIGH',
        },
      });
      secondTicketId = secondTicket.id;
      const list = () => send('get', '/tickets').set('Cookie', cookie);
      const response = await list()
        .query({
          search: ticketTag,
          status: 'OPEN',
          sortBy: 'priority',
          sortOrder: 'desc',
          page: 1,
          limit: 1,
        })
        .expect(200);
      assert.equal(response.body.data.length, 1);
      assert.equal(response.body.meta.total, 2);
      assert.equal(response.body.meta.totalPages, 2);
      assert.equal(response.body.data[0].id, secondTicketId);
      const secondPage = await list()
        .query({
          search: ticketTag,
          sortBy: 'priority',
          sortOrder: 'desc',
          page: 2,
          limit: 1,
        })
        .expect(200);
      assert.equal(secondPage.body.data[0].id, ownTicketId);
      await list().query({ page: 0 }).expect(400);
      await list().query({ limit: 101 }).expect(400);
      await list().query({ status: 'INVALID' }).expect(400);
      await list().query({ sortBy: 'invalid' }).expect(400);
    },
  );

  await suite.test('only staff can access the ticket queue', async () => {
    const queue = () => send('get', '/tickets/queue').set('Cookie', cookie);
    await queue().expect(403);
    try {
      for (const role of ['AGENT', 'ADMIN']) {
        await tx.user.update({ where: { id: userId }, data: { role } });
        const response = await queue()
          .query({ search: ticketTag, assignment: 'unassigned' })
          .expect(200);
        assert.equal(response.body.meta.total, 3);
        const ids = response.body.data.map((ticket) => ticket.id);
        assert.ok(ids.includes(ownTicketId));
        assert.ok(ids.includes(secondTicketId));
        assert.ok(ids.includes(otherTicketId));
        await send('get', `/tickets/${otherTicketId}`)
          .set('Cookie', cookie)
          .expect(200);
        await send('post', '/tickets')
          .set('Cookie', cookie)
          .set('X-CSRF-Protection', '1')
          .send({
            subject: 'Unauthorized ticket',
            description: 'Staff cannot create tickets.',
          })
          .expect(403);
      }
    } finally {
      await tx.user.update({
        where: { id: userId },
        data: { role: 'CUSTOMER' },
      });
    }
    await send('get', '/tickets/queue').expect(401);
  });

  // 5. Ticket management and activity history
  await suite.test('ticket lifecycle and activity history', async () => {
    const agent = await tx.user.create({
      data: {
        name: 'Second Agent',
        email: `${randomUUID()}@example.invalid`,
        role: 'AGENT',
        active: false,
      },
    });

    const setRole = (role) =>
      tx.user.update({
        where: { id: userId },
        data: { role },
      });

    const write = (method, path) =>
      send(method, path).set('Cookie', cookie).set('X-CSRF-Protection', '1');

    const response = await write('post', '/tickets')
      .send({
        subject: 'Ticket lifecycle test',
        description: 'Testing ticket management operations.',
      })
      .expect(201);

    const ticketId = response.body.id;
    const path = `/tickets/${ticketId}`;

    try {
      // Customer cannot claim or view activity
      await write('post', `${path}/claim`).expect(403);

      await send('get', `${path}/activity`).set('Cookie', cookie).expect(403);

      // Agent claims ticket
      await setRole('AGENT');

      await write('post', `${path}/claim`).expect(200);

      // Duplicate claim
      await write('post', `${path}/claim`).expect(409);

      // Agent cannot perform admin assignment
      await write('patch', `${path}/assign`)
        .send({ agentId: agent.id })
        .expect(403);

      // Invalid status transition
      await write('patch', `${path}/status`)
        .send({ status: 'RESOLVED' })
        .expect(409);

      // Valid status transition
      await write('patch', `${path}/status`)
        .send({ status: 'IN_PROGRESS' })
        .expect(200);

      // Partial classification update
      const classification = await write('patch', `${path}/classification`)
        .send({ priority: 'HIGH' })
        .expect(200);

      assert.equal(classification.body.priority, 'HIGH');
      assert.equal(classification.body.category, 'UNCATEGORIZED');

      // Invalid classification requests
      await write('patch', `${path}/classification`).send({}).expect(400);

      await write('patch', `${path}/classification`)
        .send({ priority: null })
        .expect(400);

      // Admin reassignment
      await setRole('ADMIN');

      // Disabled agent cannot be assigned
      await write('patch', `${path}/assign`)
        .send({ agentId: agent.id })
        .expect(400);

      await tx.user.update({
        where: { id: agent.id },
        data: { active: true },
      });

      await write('patch', `${path}/assign`)
        .send({ agentId: agent.id })
        .expect(200);

      // Previous agent loses management permission
      await setRole('AGENT');

      await write('patch', `${path}/status`)
        .send({ status: 'RESOLVED' })
        .expect(404);

      await write('patch', `${path}/classification`)
        .send({ priority: 'URGENT' })
        .expect(404);

      // Agent can still view history
      const history = await send('get', `${path}/activity`)
        .set('Cookie', cookie)
        .expect(200);

      assert.equal(history.body.meta.total, 5);

      const actions = history.body.data.map((activity) => activity.action);

      assert.deepEqual(
        actions.sort(),
        [
          'TICKET_CREATED',
          'TICKET_CLAIMED',
          'TICKET_STATUS_CHANGED',
          'TICKET_CLASSIFICATION_CHANGED',
          'TICKET_REASSIGNED',
        ].sort(),
      );
    } finally {
      await setRole('CUSTOMER');
    }
  });

  // 6. Staff management: creation, listing, login and session revocation
  let agentId;
  let agentCookie;
  let secondAgentCookie;
  const agentEmail = `${randomUUID()}@example.invalid`;
  const agentPassword = 'ExampleAgentPassword123!';

  await suite.test('only admins can create agents', async () => {
    const payload = {
      name: 'Test Agent',
      email: agentEmail,
      password: agentPassword,
    };
    const createAgent = () =>
      send('post', '/users/agents')
        .set('Cookie', cookie)
        .set('X-CSRF-Protection', '1');

    await createAgent().send(payload).expect(403);
    await tx.user.update({ where: { id: userId }, data: { role: 'ADMIN' } });
    await createAgent()
      .send({ ...payload, role: 'ADMIN' })
      .expect(400);
    const response = await createAgent().send(payload).expect(201);
    agentId = response.body.id;
    assert.equal(response.body.role, 'AGENT');
    assert.equal(response.body.active, true);
    assert.equal(response.body.password, undefined);

    const account = await tx.account.findFirst({
      where: { userId: agentId, providerId: 'credential' },
    });
    assert.ok(account);
    assert.equal(account.accountId, agentId);
    assert.equal(await argon2.verify(account.password, agentPassword), true);
    assert.equal(await tx.session.count({ where: { userId: agentId } }), 0);
  });

  await suite.test(
    'admin can list agents and provisioned agent can login',
    async () => {
      const response = await send('get', '/users/agents')
        .set('Cookie', cookie)
        .query({ search: agentEmail, active: true, page: 1, limit: 10 })
        .expect(200);
      assert.equal(response.body.meta.total, 1);
      assert.equal(response.body.data.length, 1);
      assert.equal(response.body.data[0].id, agentId);

      const login = async () => {
        const result = await send('post', '/api/auth/sign-in/email')
          .send({ email: agentEmail, password: agentPassword })
          .expect(200);
        return getSessionCookie(result);
      };
      agentCookie = await login();
      secondAgentCookie = await login();
      const profile = await send('get', '/users/me')
        .set('Cookie', agentCookie)
        .expect(200);
      assert.equal(profile.body.role, 'AGENT');
      await send('get', '/users/agents').set('Cookie', agentCookie).expect(403);
      assert.equal(await tx.session.count({ where: { userId: agentId } }), 2);
    },
  );

  await suite.test('disabling an agent revokes all sessions', async () => {
    const disable = (id) =>
      send('patch', `/users/agents/${id}/disable`)
        .set('Cookie', cookie)
        .set('X-CSRF-Protection', '1');
    try {
      await disable(userId).expect(404);
      await disable(agentId).expect(200).expect({ id: agentId, active: false });
      const agent = await tx.user.findUnique({ where: { id: agentId } });
      assert.equal(agent.active, false);
      assert.equal(await tx.session.count({ where: { userId: agentId } }), 0);
      for (const oldCookie of [agentCookie, secondAgentCookie]) {
        await send('get', '/users/me').set('Cookie', oldCookie).expect(401);
      }
      await send('post', '/api/auth/sign-in/email')
        .send({ email: agentEmail, password: agentPassword })
        .expect(401);
      await disable(agentId).expect(200);
    } finally {
      await tx.user.update({
        where: { id: userId },
        data: { role: 'CUSTOMER' },
      });
    }
  });

  // 7. Account disabling, logout and session expiry
  await suite.test(
    'disabled account cannot reuse its session or create a new one',
    async () => {
      await tx.user.update({
        where: { id: userId },
        data: { active: false },
      });
      await send('get', '/users/me').set('Cookie', cookie).expect(403);
      await send('post', '/testing/body')
        .set('Cookie', cookie)
        .send({})
        .expect(403);
      await send('get', '/api/auth/get-session')
        .set('Cookie', cookie)
        .expect(403);
      await send('post', '/api/auth/update-user')
        .set('Cookie', cookie)
        .send({ name: 'Disabled mutation' })
        .expect(403);
      const count = await tx.session.count({ where: { userId } });
      await signIn().expect(401);
      assert.equal(await tx.session.count({ where: { userId } }), count);
      await send('post', '/api/auth/sign-out')
        .set('Cookie', cookie)
        .send({})
        .expect(200);
      assert.equal(await tx.session.count({ where: { id: sessionId } }), 0);
      await tx.user.update({
        where: { id: userId },
        data: { active: true },
      });
      const login = await signIn().expect(200);
      cookie = getSessionCookie(login);
      sessionId = (
        await tx.session.findUnique({
          where: { token: login.body.token },
        })
      ).id;
    },
  );
  await suite.test(
    'logout deletes persisted session and rejects revoked or invalid cookies',
    async () => {
      const response = await send('post', '/api/auth/sign-out')
        .set('Cookie', cookie)
        .send({})
        .expect(200);
      assert.equal(response.body.success, true);
      assert.equal(await tx.session.count({ where: { id: sessionId } }), 0);
      await send('get', '/users/me').set('Cookie', cookie).expect(401);
      await send('get', '/users/me')
        .set('Cookie', 'ai-support.session_token=invalid')
        .expect(401);
      const session = await send('get', '/api/auth/get-session')
        .set('Cookie', cookie)
        .expect(200);
      assert.equal(session.body, null);
    },
  );
  await suite.test('expired database session cannot authenticate', async () => {
    const login = await signIn().expect(200);
    const expiredCookie = getSessionCookie(login);
    const session = await tx.session.findUnique({
      where: { token: login.body.token },
    });
    await tx.session.update({
      where: { id: session.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await send('get', '/users/me').set('Cookie', expiredCookie).expect(401);
    const lookup = await send('get', '/api/auth/get-session')
      .set('Cookie', expiredCookie)
      .expect(200);
    assert.equal(lookup.body, null);
  });
  await suite.test(
    'repeated authentication attempts hit enabled in-memory rate limiting',
    async () => {
      const statuses = [];
      for (let i = 0; i < 5; i++) {
        statuses.push(
          (
            await send('post', '/api/auth/sign-in/email', '203.0.113.1').send({
              email,
              password: 'WrongPassword123!',
            })
          ).status,
        );
      }
      assert.ok(statuses.includes(429));
    },
  );
  await suite.test(
    'deleted user cannot reuse a previously valid session',
    async () => {
      const login = await signIn().expect(200);
      const deletedCookie = getSessionCookie(login);
      await tx.activityLog.deleteMany({
        where: {
          OR: [{ actorId: userId }, { ticket: { customerId: userId } }],
        },
      });
      await tx.ticket.deleteMany({ where: { customerId: userId } });
      await tx.user.delete({ where: { id: userId } });
      await send('get', '/testing/security/admin')
        .set('Cookie', deletedCookie)
        .expect(401);
      await send('get', '/users/me').set('Cookie', deletedCookie).expect(401);
    },
  );
}

// Separate connections exercise actual database contention; fixtures are cleaned up.
test(
  'concurrent claiming and transaction rollback',
  { timeout: 120000 },
  async () => {
    await withDatabaseClient(async (prisma) => {
      const [database] = await prisma.$queryRaw`
      SELECT current_database() AS db,
             current_schema() AS schema
    `;

      assert.equal(database.db, 'ai_support_better_auth');
      assert.equal(database.schema, 'public');

      const customerId = randomUUID();
      const agentA = randomUUID();
      const agentB = randomUUID();

      const ticketId = randomUUID();
      const rollbackTicketId = randomUUID();

      const userIds = [customerId, agentA, agentB];
      const ticketIds = [ticketId, rollbackTicketId];

      const activityService = new ActivityService(prisma);

      const service = new TicketsService(
        prisma,
        new TicketAccessService(),
        activityService,
      );

      try {
        // Create isolated test records
        await prisma.user.createMany({
          data: userIds.map((id) => ({
            id,
            name: 'Concurrency Test User',
            email: `${id}@example.invalid`,
            role: id === customerId ? 'CUSTOMER' : 'AGENT',
            active: true,
          })),
        });

        await prisma.ticket.createMany({
          data: ticketIds.map((id) => ({
            id,
            customerId,
            subject: 'Concurrency test',
            description: 'Testing atomic ticket claiming.',
          })),
        });

        // Concurrent service calls
        const results = await Promise.allSettled([
          service.claimTicket(ticketId, agentA),
          service.claimTicket(ticketId, agentB),
        ]);

        const successes = results.filter((r) => r.status === 'fulfilled');

        const failures = results.filter((r) => r.status === 'rejected');

        assert.equal(successes.length, 1);
        assert.equal(failures.length, 1);
        assert.equal(failures[0].reason.getStatus(), 409);

        const ticket = await prisma.ticket.findUnique({
          where: { id: ticketId },
        });

        assert.equal(
          ticket.assignedAgentId,
          successes[0].value.assignedAgentId,
        );

        const activities = await prisma.activityLog.findMany({
          where: {
            ticketId,
            action: 'TICKET_CLAIMED',
          },
        });

        assert.equal(activities.length, 1);
        assert.equal(activities[0].actorId, ticket.assignedAgentId);

        // Simulate failure after writing the activity
        const failingActivityService = {
          async record(tx, input) {
            await activityService.record(tx, input);
            throw new Error('SIMULATED_FAILURE');
          },
        };

        const failingService = new TicketsService(
          prisma,
          new TicketAccessService(),
          failingActivityService,
        );

        await assert.rejects(
          failingService.claimTicket(rollbackTicketId, agentA),
          /SIMULATED_FAILURE/,
        );

        const rollbackTicket = await prisma.ticket.findUnique({
          where: { id: rollbackTicketId },
        });

        assert.equal(rollbackTicket.assignedAgentId, null);

        assert.equal(
          await prisma.activityLog.count({
            where: { ticketId: rollbackTicketId },
          }),
          0,
        );
      } finally {
        // Delete only the records created by this test
        await prisma.$transaction(async (tx) => {
          await tx.activityLog.deleteMany({
            where: { ticketId: { in: ticketIds } },
          });

          await tx.ticket.deleteMany({
            where: { id: { in: ticketIds } },
          });

          await tx.user.deleteMany({
            where: { id: { in: userIds } },
          });
        });
      }
    });
  },
);
