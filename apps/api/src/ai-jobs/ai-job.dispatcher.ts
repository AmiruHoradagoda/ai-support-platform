import { AiJobStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { AiQueueProducer } from './queue/ai-queue.producer';
import { AI_MAX_ATTEMPTS } from './queue/ai-queue.constants';
import type { AiQueuePayload } from './queue/ai-queue.constants';
type QueuedAiJob = {
  id: string;
  execution: number;
  attempts: number;
};

export class AiJobDispatcher {
  private lastId?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly producer: AiQueueProducer,
  ) {}

  async dispatchBatch(): Promise<void> {
    const jobs = await this.prisma.aiJob.findMany({
      where: {
        status: AiJobStatus.QUEUED,

        ...(this.lastId ? { id: { gt: this.lastId } } : {}),
      },

      orderBy: { id: 'asc' },
      take: 50,

      select: {
        id: true,
        execution: true,
        attempts: true,
      },
    });

    for (const job of jobs) {
      await this.dispatchQueuedJob(job);
    }

    this.lastId = jobs.length === 50 ? jobs[jobs.length - 1].id : undefined;
  }

  private async failQueuedJob(
    job: QueuedAiJob,
    errorCode: string,
  ): Promise<void> {
    await this.prisma.aiJob.updateMany({
      where: {
        id: job.id,
        execution: job.execution,
        attempts: job.attempts,
        status: AiJobStatus.QUEUED,
      },
      data: {
        status: AiJobStatus.FAILED,
        errorCode,
        completedAt: new Date(),
      },
    });
  }

  private async dispatchQueuedJob(job: QueuedAiJob): Promise<void> {
    if (job.attempts >= AI_MAX_ATTEMPTS) {
      await this.failQueuedJob(job, 'ATTEMPTS_EXHAUSTED');
      return;
    }

    const payload: AiQueuePayload = {
      aiJobId: job.id,
      execution: job.execution,
    };

    const queueJob = await this.producer.getJob(payload);

    if (!queueJob) {
      await this.producer.enqueue(payload);
      return;
    }

    const queueState = await queueJob.getState();

    if (queueState === 'failed') {
      await this.failQueuedJob(job, 'QUEUE_JOB_FAILED');
      return;
    }

    if (queueState === 'completed') {
      await this.failQueuedJob(job, 'QUEUE_STATE_MISMATCH');
    }
  }
}
