require('reflect-metadata');
require('ts-node').register({ experimentalResolver: true });

const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('../../src/generated/prisma/client.ts');

// Resolve .env relative to this file, never print it, and reject other databases.
const local = require('dotenv').parse(
  fs.readFileSync(path.join(__dirname, '../../.env')),
);
const databaseURL = process.env.DATABASE_URL || local.DATABASE_URL;
assert.ok(databaseURL, 'The isolated test database must be configured');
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

// Load application modules only after the synthetic auth environment is ready.
const { Test } = require('@nestjs/testing');
const { AppModule } = require('../../src/app.module.ts');
const { PrismaService } = require('../../src/prisma/prisma.service.ts');
const { configureApplication } = require('../../src/configure-app.ts');
const { BodyProbeController } = require('../fixtures/body-probe.controller.ts');
const {
  SecurityProbeController,
} = require('../fixtures/security-probe.controller.ts');

function transactionProvider(tx) {
  let savepoint = 0;
  return new Proxy(tx, {
    get(object, property) {
      // Nest must not connect/disconnect the transaction as if it were a client.
      if (['onModuleInit', 'onModuleDestroy'].includes(property))
        return undefined;
      if (property !== '$transaction') return Reflect.get(object, property);

      // Better Auth's nested transactions become savepoints inside the outer
      // rollback-only transaction. Names come only from this local counter.
      return async (callback) => {
        const name = `auth_test_${++savepoint}`;
        await tx.$executeRawUnsafe(`SAVEPOINT ${name}`);
        try {
          // Staff listing uses Prisma's array form; all operations still run
          // through the injected outer transaction and are rolled back together.
          const result = Array.isArray(callback)
            ? await Promise.all(callback)
            : await callback(tx);
          await tx.$executeRawUnsafe(`RELEASE SAVEPOINT ${name}`);
          return result;
        } catch (error) {
          await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT ${name}`);
          throw error;
        }
      };
    },
  });
}

async function createTestApp(tx) {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [BodyProbeController, SecurityProbeController],
  })
    .overrideProvider(PrismaService)
    .useValue(transactionProvider(tx))
    .compile();
  const app = module.createNestApplication({
    bodyParser: false,
    logger: false,
  });
  configureApplication(app);
  try {
    await app.init();
    return app;
  } catch (error) {
    await app.close();
    throw error;
  }
}

async function withDatabaseClient(run) {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseURL }),
  });
  try {
    return await run(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

async function withRollbackDatabase(run) {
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
      prisma.ticket.count(),
      prisma.activityLog.count(),
    ]);
  try {
    const before = await counts();
    try {
      await assert.rejects(
        prisma.$transaction(
          async (tx) => {
            await run(tx);
            throw rollback;
          },
          { timeout: 110000, maxWait: 5000 },
        ),
        (error) => error === rollback,
      );
    } finally {
      assert.deepEqual(
        await counts(),
        before,
        'All test rows must be rolled back',
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

function sessionCookie(response) {
  const cookie = (response.headers['set-cookie'] || []).find((value) =>
    value.startsWith('ai-support.session_token='),
  );
  assert.ok(cookie, 'Login must set a session cookie');
  return cookie.split(';')[0];
}

module.exports = {
  createTestApp,
  withRollbackDatabase,
  withDatabaseClient,
  sessionCookie,
};
