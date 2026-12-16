require('reflect-metadata');
require('ts-node').register({ experimentalResolver: true });
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { test } = require('node:test');
const fs = require('node:fs');
const request = require('supertest');
const argon2 = require('argon2');
const { Test } = require('@nestjs/testing');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('../src/generated/prisma/client.ts');

// Never inherit or print real auth secrets. Only use the existing isolated DB.
const local = require('dotenv').parse(fs.readFileSync('.env'));
const databaseURL = process.env.DATABASE_URL || local.DATABASE_URL;
const target = new URL(databaseURL);
assert.equal(target.pathname, '/ai_support_better_auth');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(target.hostname));
Object.assign(process.env, {
  DATABASE_URL: databaseURL,
  NODE_ENV: 'test',
  BETTER_AUTH_URL: 'http://localhost:3001',
  FRONTEND_URL: 'http://localhost:3000',
  BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
});
const { AppModule } = require('../src/app.module.ts');
const { PrismaService } = require('../src/prisma/prisma.service.ts');
const { configureApplication } = require('../src/configure-app.ts');
const { BodyProbeController } = require('./body-probe.controller.ts');
const {
  AuthorizationProbeController,
  SecurityProbeController,
  PublicConflictProbeController,
} = require('./authorization-probe.controller.ts');
const authorizationTests = require('./authorization-runtime.cjs');

test(
  'Better Auth runtime contract in one rollback-only PostgreSQL transaction',
  { timeout: 120000 },
  async (suite) => {
    const prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: databaseURL }),
    });
    const rollback = new Error('ROLLBACK_AUTH_RUNTIME_TEST');
    const counts = () =>
      Promise.all([
        prisma.user.count(),
        prisma.account.count(),
        prisma.session.count(),
        prisma.verification.count(),
      ]);
    try {
      const before = await counts();
      await assert.rejects(
        prisma.$transaction(
          async (tx) => {
            // All HTTP auth writes and domain reads share this transaction. Nested
            // adapter transactions get savepoints, and nothing is ever committed.
            let savepoint = 0;
            const transactional = new Proxy(tx, {
              get(object, property) {
                if (
                  property === 'onModuleInit' ||
                  property === 'onModuleDestroy'
                )
                  return undefined;
                if (property === '$transaction')
                  return async (callback) => {
                    const name = `auth_test_${++savepoint}`;
                    await tx.$executeRawUnsafe(`SAVEPOINT ${name}`);
                    try {
                      const result = await callback(tx);
                      await tx.$executeRawUnsafe(`RELEASE SAVEPOINT ${name}`);
                      return result;
                    } catch (error) {
                      await tx.$executeRawUnsafe(
                        `ROLLBACK TO SAVEPOINT ${name}`,
                      );
                      throw error;
                    }
                  };
                return Reflect.get(object, property);
              },
            });
            const module = await Test.createTestingModule({
              imports: [AppModule],
              controllers: [
                BodyProbeController,
                AuthorizationProbeController,
                SecurityProbeController,
                PublicConflictProbeController,
              ],
            })
              .overrideProvider(PrismaService)
              .useValue(transactional)
              .compile();
            const app = module.createNestApplication({
              bodyParser: false,
              logger: false,
            });
            configureApplication(app);
            await app.init();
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
            try {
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
                    { name: 'Customer', email, password: 'x'.repeat(14) },
                    { name: 'Customer', email, password: 'x'.repeat(129) },
                  ]) {
                    const response = await send(
                      'post',
                      '/api/auth/sign-up/email',
                    ).send(body);
                    assert.equal(response.status, 400);
                  }
                  for (const length of [15, 128]) {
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
                  assert.equal(
                    await argon2.verify(accounts[0].password, password),
                    true,
                  );
                  assert.equal(
                    await tx.session.count({ where: { userId } }),
                    0,
                  );
                  assert.ok(
                    !JSON.stringify(response.body).includes(
                      accounts[0].password,
                    ),
                  );
                },
              );
              await suite.test(
                'duplicate email and wrong/unknown credentials are rejected',
                async () => {
                  // Better Auth 1.7.30 uses a generic 200 response with autoSignIn=false
                  // to avoid email enumeration. It must not create another user/account.
                  const count = await tx.user.count();
                  const duplicate = await send(
                    'post',
                    '/api/auth/sign-up/email',
                  )
                    .send({ name: 'Duplicate', email, password })
                    .expect(200);
                  assert.equal(duplicate.body.token, null);
                  assert.equal(await tx.user.count(), count);
                  assert.equal(
                    await tx.account.count({ where: { userId } }),
                    1,
                  );
                  await send('post', '/api/auth/sign-in/email')
                    .send({ email, password: 'IncorrectPassword123!' })
                    .expect(401);
                  await send('post', '/api/auth/sign-in/email')
                    .send({
                      email: `${randomUUID()}@example.invalid`,
                      password,
                    })
                    .expect(401);
                  assert.equal(
                    await tx.session.count({ where: { userId } }),
                    0,
                  );
                },
              );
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
                  assert.ok(
                    Math.abs(expiry - session.createdAt - 86400000) < 2000,
                  );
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
              await suite.test(
                'NestJS JSON parsing and validation remain enabled; business form writes are rejected',
                async () => {
                  await send('post', '/testing/body')
                    .set('Cookie', cookie)
                    .send({ message: 'parsed' })
                    .expect(201)
                    .expect({ message: 'parsed' });
                  await send('post', '/testing/body')
                    .set('Cookie', cookie)
                    .type('form')
                    .send({ message: 'parsed form' })
                    .expect(415);
                  await send('post', '/testing/body')
                    .set('Cookie', cookie)
                    .send({ message: 'x' })
                    .expect(400);
                  await send('post', '/testing/body')
                    .set('Cookie', cookie)
                    .send({ message: 'valid', extra: true })
                    .expect(400);
                  await send('post', '/testing/body/failure')
                    .set('Cookie', cookie)
                    .send({})
                    .expect(500)
                    .expect({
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
              await authorizationTests({
                suite,
                app,
                tx,
                send,
                cookie,
                userId,
              });
              await suite.test(
                'untrusted origin is rejected and credentialed CORS is restricted',
                async () => {
                  const forbidden = await send(
                    'post',
                    '/api/auth/sign-in/email',
                  )
                    .set('Origin', 'https://untrusted.invalid')
                    .send({ email, password });
                  assert.equal(forbidden.status, 403);
                  assert.notEqual(
                    forbidden.headers['access-control-allow-origin'],
                    'https://untrusted.invalid',
                  );
                  const allowed = await send(
                    'options',
                    '/api/auth/sign-in/email',
                  )
                    .set('Access-Control-Request-Method', 'POST')
                    .expect(204);
                  assert.equal(
                    allowed.headers['access-control-allow-origin'],
                    process.env.FRONTEND_URL,
                  );
                  assert.equal(
                    allowed.headers['access-control-allow-credentials'],
                    'true',
                  );
                  await send('post', '/api/auth/sign-out')
                    .set('Cookie', cookie)
                    .set('Sec-Fetch-Site', 'cross-site')
                    .set('Origin', 'https://untrusted.invalid')
                    .send({})
                    .expect(403);
                  assert.ok(
                    await tx.session.findUnique({ where: { id: sessionId } }),
                  );
                },
              );
              await suite.test(
                'disabled account cannot reuse its session or create a new one',
                async () => {
                  await tx.user.update({
                    where: { id: userId },
                    data: { active: false },
                  });
                  await send('get', '/users/me')
                    .set('Cookie', cookie)
                    .expect(403);
                  await send('post', '/testing/security')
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
                  assert.equal(
                    await tx.session.count({ where: { userId } }),
                    count,
                  );
                  await send('post', '/api/auth/sign-out')
                    .set('Cookie', cookie)
                    .send({})
                    .expect(200);
                  assert.equal(
                    await tx.session.count({ where: { id: sessionId } }),
                    0,
                  );
                  await tx.user.update({
                    where: { id: userId },
                    data: { active: true },
                  });
                  const login = await signIn().expect(200);
                  cookie = login.headers['set-cookie']
                    .find((value) =>
                      value.startsWith('ai-support.session_token='),
                    )
                    .split(';')[0];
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
                  assert.equal(
                    await tx.session.count({ where: { id: sessionId } }),
                    0,
                  );
                  await send('get', '/users/me')
                    .set('Cookie', cookie)
                    .expect(401);
                  await send('get', '/users/me')
                    .set('Cookie', 'ai-support.session_token=invalid')
                    .expect(401);
                  const session = await send('get', '/api/auth/get-session')
                    .set('Cookie', cookie)
                    .expect(200);
                  assert.equal(session.body, null);
                },
              );
              await suite.test(
                'expired database session cannot authenticate',
                async () => {
                  const login = await signIn().expect(200);
                  const expiredCookie = login.headers['set-cookie']
                    .find((value) =>
                      value.startsWith('ai-support.session_token='),
                    )
                    .split(';')[0];
                  const session = await tx.session.findUnique({
                    where: { token: login.body.token },
                  });
                  await tx.session.update({
                    where: { id: session.id },
                    data: { expiresAt: new Date(Date.now() - 1000) },
                  });
                  await send('get', '/users/me')
                    .set('Cookie', expiredCookie)
                    .expect(401);
                  const lookup = await send('get', '/api/auth/get-session')
                    .set('Cookie', expiredCookie)
                    .expect(200);
                  assert.equal(lookup.body, null);
                },
              );
              await suite.test(
                'repeated authentication attempts hit enabled in-memory rate limiting',
                async () => {
                  const statuses = [];
                  for (let i = 0; i < 5; i++) {
                    statuses.push(
                      (
                        await send(
                          'post',
                          '/api/auth/sign-in/email',
                          '203.0.113.1',
                        ).send({ email, password: 'WrongPassword123!' })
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
                  const deletedCookie = login.headers['set-cookie']
                    .find((value) =>
                      value.startsWith('ai-support.session_token='),
                    )
                    .split(';')[0];
                  await tx.user.delete({ where: { id: userId } });
                  await send('get', '/testing/security')
                    .set('Cookie', deletedCookie)
                    .expect(401);
                  await send('get', '/users/me')
                    .set('Cookie', deletedCookie)
                    .expect(401);
                },
              );
            } finally {
              await app.close();
            }
            throw rollback;
          },
          { timeout: 110000, maxWait: 5000 },
        ),
        (error) => error === rollback,
      );
      assert.deepEqual(
        await counts(),
        before,
        'all test data must be rolled back',
      );
    } finally {
      await prisma.$disconnect();
    }
  },
);
