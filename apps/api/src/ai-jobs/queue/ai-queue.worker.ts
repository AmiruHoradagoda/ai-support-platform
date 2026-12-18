import { Worker } from 'bullmq';
import type { Job } from 'bullmq';

import { AI_QUEUE_NAME } from './ai-queue.constants';
import type { AiQueuePayload } from './ai-queue.constants';

import { createRedisConnection } from './redis.connection';

export function createAiWorker(
  processor: (job: Job<AiQueuePayload>) => Promise<void>,
) {
  const connection = createRedisConnection('worker');

  const worker = new Worker<AiQueuePayload>(AI_QUEUE_NAME, processor, {
    connection,
    concurrency: 1,
    autorun: false,
  });

  worker.on('error', () => {
    console.error('AI worker error');
  });

  return {
    worker,

    async close() {
      try {
        await worker.close();
      } finally {
        connection.disconnect();
      }
    },
  };
}
