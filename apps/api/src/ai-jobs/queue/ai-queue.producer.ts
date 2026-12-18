import { Queue } from 'bullmq';

import {
  AI_QUEUE_NAME,
  AI_JOB_NAME,
  buildQueueJobId,
  AI_BACKOFF_DELAY_MS,
  AI_MAX_ATTEMPTS,
} from './ai-queue.constants';

import type { AiQueuePayload } from './ai-queue.constants';

import { createRedisConnection } from './redis.connection';

export class AiQueueProducer {
  private readonly connection = createRedisConnection('producer');

  private readonly queue = new Queue<AiQueuePayload>(AI_QUEUE_NAME, {
    connection: this.connection,
  });

  constructor() {
    this.queue.on('error', () => {
      console.error('AI queue error');
    });
  }

  async enqueue(payload: AiQueuePayload) {
    this.ensureReady();
    return this.queue.add(AI_JOB_NAME, payload, {
      jobId: buildQueueJobId(payload),

      attempts: AI_MAX_ATTEMPTS,

      backoff: {
        type: 'exponential',
        delay: AI_BACKOFF_DELAY_MS,
      },
      removeOnComplete: false,
      removeOnFail: false,
    });
  }

  async getJob(payload: AiQueuePayload) {
    this.ensureReady();
    return this.queue.getJob(buildQueueJobId(payload));
  }

  async close() {
    try {
      await this.queue.close();
    } finally {
      this.connection.disconnect();
    }
  }

  private ensureReady(): void {
    if (this.connection.status !== 'ready') {
      throw new Error('Redis connection is not ready');
    }
  }

  //for testing pourpouse
  async waitUntilReady(): Promise<void> {
    await this.queue.waitUntilReady();
  }
}
