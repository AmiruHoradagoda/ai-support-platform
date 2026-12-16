require('dotenv/config');
require('ts-node').register({
  experimentalResolver: true,
});

const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('../src/generated/prisma/client.ts');

async function main() {
  const [userId, email] = process.argv.slice(2);

  if (!userId || !email) {
    console.error('User ID and email are required.');
    process.exitCode = 1;
    return;
  }

  const databaseURL = process.env.DATABASE_URL;
  const target = new URL(databaseURL);

  // Only allow the isolated local development database.
  if (
    process.env.NODE_ENV === 'production' ||
    !['postgres:', 'postgresql:'].includes(target.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
    target.pathname !== '/ai_support_better_auth' ||
    (target.searchParams.get('schema') ?? 'public') !== 'public'
  ) {
    throw new Error('Unsafe database target');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: databaseURL,
    }),
  });

  try {
    const [database] = await prisma.$queryRaw`
      SELECT current_database() AS name
    `;

    if (database.name !== 'ai_support_better_auth') {
      throw new Error('Unexpected database');
    }

    await prisma.$transaction(
      async (tx) => {
        const admin = await tx.user.findFirst({
          where: { role: 'ADMIN' },
        });

        if (admin) {
          console.error('An admin account already exists.');
          process.exitCode = 1;
          return;
        }

        const result = await tx.user.updateMany({
          where: {
            id: userId,
            email: email.trim().toLowerCase(),
            role: 'CUSTOMER',
            active: true,
          },
          data: {
            role: 'ADMIN',
          },
        });

        if (result.count !== 1) {
          console.error('No eligible account found.');
          process.exitCode = 1;
          return;
        }

        await tx.session.deleteMany({
          where: { userId },
        });

        console.log('Initial admin provisioned successfully.');
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error('Admin provisioning failed.');
  process.exitCode = 1;
});
