import { NestFactory } from '@nestjs/core';
import { setTimeout as delay } from 'node:timers/promises';

import { AiWorkerModule } from './ai-jobs/ai-worker.module';
import { PrismaService } from './prisma/prisma.service';
import { AiJobDispatcher } from './ai-jobs/ai-job.dispatcher';
import { AiQueueProducer } from './ai-jobs/queue/ai-queue.producer';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AiWorkerModule);

  try {
    const producer = new AiQueueProducer();

    try {
      const dispatcher = new AiJobDispatcher(app.get(PrismaService), producer);

      let stopping = false;

      const stop = () => {
        stopping = true;
      };

      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);

      while (!stopping) {
        try {
          await dispatcher.dispatchBatch();
        } catch {
          console.warn('Dispatch failed; retrying later');
        }

        if (!stopping) {
          await delay(3000);
        }
      }
    } finally {
      await producer.close();
    }
  } finally {
    await app.close();
  }
}

bootstrap().catch(() => {
  console.error('AI worker startup failed');
  process.exitCode = 1;
});
