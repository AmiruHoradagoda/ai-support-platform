import { AiJobStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { AiQueueProducer } from './queue/ai-queue.producer';
import {
  AI_JOB_STALE_AFTER_MS,
  AI_MAX_ATTEMPTS,
} from './queue/ai-queue.constants';
import type { AiQueuePayload } from './queue/ai-queue.constants';
type QueuedAiJob = {
  id: string;
  execution: number;
  attempts: number;
};

export class AiJobDispatcher {
  private lastId?: string;
  private runningCursor: string | undefined = undefined;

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

  async recoverRunningBatch(): Promise<void> {
    const cutoff = new Date(Date.now() - AI_JOB_STALE_AFTER_MS);

    const jobs = await this.prisma.aiJob.findMany({
      where: {
        status: AiJobStatus.RUNNING,
        startedAt: {
          lte: cutoff,
        },

        ...(this.runningCursor ? { id: { gt: this.runningCursor } } : {}),
      },
      orderBy: {
        id: 'asc',
      },
      take: 50,
      select: {
        id: true,
        execution: true,
        attempts: true,
      },
    });

    this.runningCursor =
      jobs.length === 50 ? jobs[jobs.length - 1]?.id : undefined;

    for (const job of jobs) {
      try {
        await this.recoverRunningJob(job);
      } catch {
        console.error(`AI job recovery failed: ${job.id}`);
      }
    }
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
  private async recoverRunningJob(job: QueuedAiJob): Promise<void> {
    const queueJob = await this.producer.getJob({
      aiJobId: job.id,
      execution: job.execution,
    });

    const state = await queueJob?.getState();

    if (queueJob && state !== 'failed' && state !== 'completed') {
      return;
    }

    const canRecover = !queueJob && job.attempts < AI_MAX_ATTEMPTS;

    await this.prisma.aiJob.updateMany({
      where: {
        id: job.id,
        execution: job.execution,
        attempts: job.attempts,
        status: AiJobStatus.RUNNING,
      },
      data: {
        status: canRecover ? AiJobStatus.QUEUED : AiJobStatus.FAILED,

        errorCode: canRecover ? 'WORKER_INTERRUPTED' : 'JOB_RECOVERY_FAILED',

        completedAt: canRecover ? null : new Date(),
      },
    });
  }
}
