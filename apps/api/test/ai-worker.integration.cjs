require('reflect-metadata');

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setTimeout: sleep } = require('node:timers/promises');

const { NestFactory } = require('@nestjs/core');

const { AiWorkerModule } = require('../dist/ai-jobs/ai-worker.module');
const { PrismaService } = require('../dist/prisma/prisma.service');

const {
  AiJobLifecycleService,
} = require('../dist/ai-jobs/ai-job-lifecycle.service');
const { AiJobProcessor } = require('../dist/ai-jobs/ai-job.processor');
const { AiGenerationError } = require('../dist/ai-jobs/ai-generation.error');

const { AiQueueProducer } = require('../dist/ai-jobs/queue/ai-queue.producer');
const { createAiWorker } = require('../dist/ai-jobs/queue/ai-queue.worker');

async function waitFor(condition, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (await condition()) {
      return;
    }

    await sleep(100);
  }

  throw new Error('Test timed out');
}
test('Temporary failure followed by successful retry', async () => {
  assert.equal(process.env.REDIS_URL, 'redis://127.0.0.1:6380');

  const ticketId = process.env.SUPPORT_TEST_TICKET_ID;
  assert.ok(ticketId, 'Test ticket ID is required');

  const app = await NestFactory.createApplicationContext(AiWorkerModule, {
    logger: false,
  });

  const prisma = app.get(PrismaService);
  const lifecycle = app.get(AiJobLifecycleService);

  let producer;
  let handle;
  let fixtureId;
  let queueJob;

  try {
    const [database] = await prisma.$queryRaw`
      SELECT current_database() AS name
    `;

    assert.equal(database.name, 'ai_support_better_auth');

    const databaseUrl = new URL(process.env.DATABASE_URL);
    assert.ok(
      ['localhost', '127.0.0.1'].includes(databaseUrl.hostname),
      'Only local development databases are allowed',
    );

    const fixture = await prisma.aiJob.create({
      data: {
        ticketId,
        type: 'TRIAGE',
      },
    });

    fixtureId = fixture.id;

    let calls = 0;

    const generator = {
      async generate() {
        calls++;

        if (calls === 1) {
          throw new AiGenerationError('PROVIDER_UNAVAILABLE', true);
        }

        return {
          summary: 'Integration test suggestion',
        };
      },
    };

    const processor = new AiJobProcessor(lifecycle, generator);

    producer = new AiQueueProducer();
    await producer.waitUntilReady();

    handle = createAiWorker((job) => processor.process(job));

    await handle.worker.waitUntilReady();

    let workerError;

    void handle.worker.run().catch((error) => {
      workerError = error;
    });

    const payload = {
      aiJobId: fixture.id,
      execution: fixture.execution,
    };

    queueJob = await producer.enqueue(payload);

    await waitFor(async () => {
      if (workerError) throw workerError;

      const job = await producer.getJob(payload);

      return (await job?.getState()) === 'completed';
    });

    const result = await prisma.aiJob.findUniqueOrThrow({
      where: { id: fixture.id },
      include: { suggestion: true },
    });

    assert.equal(result.status, 'SUCCEEDED');
    assert.equal(result.attempts, 2);
    assert.equal(result.errorCode, null);
    assert.equal(calls, 2);
    assert.ok(result.suggestion);

    assert.equal(
      await prisma.aiSuggestion.count({
        where: { jobId: fixture.id },
      }),
      1,
    );
  } finally {
    try {
      await handle?.close();
    } finally {
      try {
        if (fixtureId) {
          await prisma.aiSuggestion.deleteMany({
            where: { jobId: fixtureId },
          });

          await prisma.aiJob.deleteMany({
            where: { id: fixtureId },
          });
        }
        await queueJob?.remove();
      } finally {
        try {
          await producer?.close();
        } finally {
          await app.close();
        }
      }
    }
  }
});
