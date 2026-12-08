const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { test } = require('node:test');
const { createAuth } = require('../src/auth/auth.config.ts');
const { parseUserInput } = require('better-auth/db');

const environment = {
  NODE_ENV: 'test',
  BETTER_AUTH_URL: 'http://localhost:3001',
  FRONTEND_URL: 'http://localhost:3000',
  BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
};

test('rejects missing or unsafe auth environment without revealing its value', () => {
  for (const key of ['BETTER_AUTH_URL', 'FRONTEND_URL', 'BETTER_AUTH_SECRET']) {
    assert.throws(
      () => createAuth({}, { ...environment, [key]: '' }),
      new RegExp(key),
    );
  }
  for (const origin of [
    '*',
    'https://*.example.com',
    'https://example.com/path',
    'https://user:password@example.com',
  ]) {
    assert.throws(
      () => createAuth({}, { ...environment, FRONTEND_URL: origin }),
      /FRONTEND_URL/,
    );
  }
  assert.throws(
    () => createAuth({}, { ...environment, NODE_ENV: 'production' }),
    /HTTPS/,
  );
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

test('public registration overrides privilege injection and profile updates cannot change it', () => {
  const { options } = createAuth({}, environment);
  assert.deepEqual(
    { ...parseUserInput(options, { role: 'ADMIN', active: false }, 'create') },
    {
      role: 'CUSTOMER',
      active: true,
    },
  );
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

test('uses database sessions with fixed 24 hour expiry and explicit security policy', async () => {
  const auth = createAuth({}, environment);
  const context = await auth.$context;
  assert.equal(context.options.session.expiresIn, 86400);
  assert.equal(context.options.session.disableSessionRefresh, true);
  assert.equal(context.options.session.cookieCache.enabled, false);
  assert.equal(context.options.emailAndPassword.autoSignIn, false);
  assert.equal(context.options.emailAndPassword.minPasswordLength, 15);
  assert.equal(context.options.emailAndPassword.maxPasswordLength, 128);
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
