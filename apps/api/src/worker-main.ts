import { NestFactory } from '@nestjs/core';
import { setTimeout as delay } from 'node:timers/promises';

import { AiWorkerModule } from './ai-jobs/ai-worker.module';
import { PrismaService } from './prisma/prisma.service';
import { AiJobDispatcher } from './ai-jobs/ai-job.dispatcher';
import { AiQueueProducer } from './ai-jobs/queue/ai-queue.producer';
import { createAiWorker } from './ai-jobs/queue/ai-queue.worker';
import { createAiSuggestionGenerator } from './ai/ai-generator.factory';

import { AiJobProcessor } from './ai-jobs/ai-job.processor';

import { AiJobLifecycleService } from './ai-jobs/ai-job-lifecycle.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AiWorkerModule);

  let producer: AiQueueProducer | undefined;
  let workerHandle: ReturnType<typeof createAiWorker> | undefined;
  let workerTask: Promise<void> | undefined;
  let stopping = false;

  const stop = () => {
    stopping = true;
  };

  try {
    const prisma = app.get(PrismaService);

    if (process.env.AI_PROCESSING_ENABLED !== 'true') {
      console.log('AI processing is disabled');
      return;
    }

    producer = new AiQueueProducer();

    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);

    const lifecycle = app.get(AiJobLifecycleService);
    const generator = createAiSuggestionGenerator(prisma);
    const processor = new AiJobProcessor(lifecycle, generator);

    workerHandle = createAiWorker((job) => processor.process(job));
    workerTask = workerHandle.worker
      .run()
      .then(() => {
        if (!stopping) {
          console.error('AI worker stopped unexpectedly');
          stopping = true;
          process.exitCode = 1;
        }
      })
      .catch(() => {
        console.error('AI worker execution failed');
        stopping = true;
        process.exitCode = 1;
      });

    const dispatcher = new AiJobDispatcher(prisma, producer);

    while (!stopping) {
      try {
        await dispatcher.recoverRunningBatch();
        await dispatcher.dispatchBatch();
      } catch {
        console.warn('Dispatch or recovery failed; retrying later');
      }

      if (!stopping) {
        await delay(3000);
      }
    }
  } finally {
    stopping = true;

    try {
      await workerHandle?.close();
      await workerTask;
    } finally {
      try {
        await producer?.close();
      } finally {
        try {
          await app.close();
        } finally {
          process.removeListener('SIGINT', stop);
          process.removeListener('SIGTERM', stop);
        }
      }
    }
  }
}

bootstrap().catch(() => {
  console.error('AI worker startup failed');
  process.exitCode = 1;
});
