const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { test } = require('node:test');
const { createAuth } = require('../../src/auth/auth.config.ts');
const { parseUserInput } = require('better-auth/db');

// Synthetic configuration only. These tests do not connect to PostgreSQL.
const environment = {
  NODE_ENV: 'test',
  BETTER_AUTH_URL: 'http://localhost:3001',
  FRONTEND_URL: 'http://localhost:3000',
  BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
};

const registration = {
  name: 'Customer',
  email: 'customer@example.com',
  password: 'ExamplePassword123!',
};

function registrationRequest(config = environment) {
  return new Request(`${config.BETTER_AUTH_URL}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: config.FRONTEND_URL,
    },
    body: JSON.stringify(registration),
  });
}

// Environment validation
test('rejects an unknown NODE_ENV', () => {
  assert.throws(
    () => createAuth({}, { ...environment, NODE_ENV: 'invalid' }),
    /NODE_ENV/,
  );
});

for (const key of ['BETTER_AUTH_URL', 'FRONTEND_URL', 'BETTER_AUTH_SECRET']) {
  test(`requires ${key}`, () => {
    assert.throws(
      () => createAuth({}, { ...environment, [key]: '' }),
      new RegExp(key),
    );
  });
}

for (const origin of [
  '*',
  'https://*.example.com',
  'https://example.com/path',
  'https://user:password@example.com',
]) {
  test(`rejects unsafe frontend origin: ${origin}`, () => {
    assert.throws(
      () => createAuth({}, { ...environment, FRONTEND_URL: origin }),
      /FRONTEND_URL/,
    );
  });
}

test('requires HTTPS in production', () => {
  assert.throws(
    () => createAuth({}, { ...environment, NODE_ENV: 'production' }),
    /HTTPS/,
  );
});

test('rejects a placeholder authentication secret', () => {
  assert.throws(
    () =>
      createAuth(
        {},
        {
          ...environment,
          BETTER_AUTH_SECRET: '<random-secret-at-least-32-characters>',
        },
      ),
    /BETTER_AUTH_SECRET/,
  );
});

test('production registration stays disabled and session cookies require HTTPS', async () => {
  const productionEnvironment = {
    ...environment,
    NODE_ENV: 'production',
    BETTER_AUTH_URL: 'https://api.example.com',
    FRONTEND_URL: 'https://app.example.com',
  };
  const auth = createAuth(
    { $transaction: async (callback) => callback({}) },
    productionEnvironment,
  );
  const context = await auth.$context;
  assert.equal(context.options.emailAndPassword.disableSignUp, true);
  assert.equal(context.authCookies.sessionToken.attributes.secure, true);
  assert.equal(context.authCookies.sessionToken.attributes.httpOnly, true);
  assert.equal(context.options.advanced.disableCSRFCheck, false);
  assert.equal(context.options.advanced.disableOriginCheck, false);
  const response = await auth.handler(
    registrationRequest(productionEnvironment),
  );
  assert.equal(response.status, 400);
});

// Server-controlled user fields
test('registration always assigns CUSTOMER and active=true', () => {
  const { options } = createAuth({}, environment);
  assert.deepEqual(
    { ...parseUserInput(options, { role: 'ADMIN', active: false }, 'create') },
    {
      role: 'CUSTOMER',
      active: true,
    },
  );
});

test('profile updates cannot change the role or active status', () => {
  const { options } = createAuth({}, environment);
  assert.throws(
    () => parseUserInput(options, { role: 'ADMIN' }, 'update'),
    /role is not allowed/,
  );
  assert.throws(
    () => parseUserInput(options, { active: true }, 'update'),
    /active is not allowed/,
  );
  assert.deepEqual(
    { ...parseUserInput(options, { active: false }, 'update') },
    {},
  );
});

test('Argon2id hashes use the selected cost and verify only the correct password', async () => {
  const { password } = createAuth({}, environment).options.emailAndPassword;
  const hash = await password.hash('ExamplePassword123!');
  assert.match(hash, /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  assert.equal(
    await password.verify({ hash, password: 'ExamplePassword123!' }),
    true,
  );
  assert.equal(
    await password.verify({ hash, password: 'WrongPassword123!' }),
    false,
  );
});

// Session settings and security defaults
test('sessions expire after 24 hours without refresh or cookie caching', async () => {
  const auth = createAuth({}, environment);
  const context = await auth.$context;
  assert.equal(context.options.session.expiresIn, 86400);
  assert.equal(context.options.session.disableSessionRefresh, true);
  assert.equal(context.options.session.cookieCache.enabled, false);
});

test('registration requires a separate login and an 8–128 character password', () => {
  const { options } = createAuth({}, environment);
  assert.equal(options.emailAndPassword.autoSignIn, false);
  assert.equal(options.emailAndPassword.minPasswordLength, 8);
  assert.equal(options.emailAndPassword.maxPasswordLength, 128);
});

test('uses Prisma, UUIDs, trusted origins and in-memory rate limiting', async () => {
  const context = await createAuth({}, environment).$context;
  assert.equal(context.options.advanced.database.generateId, 'uuid');
  assert.equal(context.options.advanced.cookiePrefix, 'ai-support');
  assert.equal(context.options.rateLimit.enabled, true);
  assert.equal(context.options.rateLimit.storage, 'memory');
  assert.equal(context.adapter.id, 'prisma');
  assert.deepEqual(context.options.trustedOrigins, [
    environment.BETTER_AUTH_URL,
    environment.FRONTEND_URL,
  ]);
});

test('unexpected authentication errors are redacted without logging their payload', async () => {
  const marker = 'synthetic-sensitive-query-argument';
  const auth = createAuth(
    {
      $transaction: async () => {
        throw new Error(marker);
      },
    },
    environment,
  );
  const messages = [];
  const originalError = console.error;
  console.error = (...args) => messages.push(args.join(' '));
  let response;
  try {
    response = await auth.handler(registrationRequest());
  } finally {
    console.error = originalError;
  }
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Authentication request failed',
  });
  assert.ok(!messages.join(' ').includes(marker));
});
