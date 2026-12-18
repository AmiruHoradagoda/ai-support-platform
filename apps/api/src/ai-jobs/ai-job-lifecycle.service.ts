import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiJobStatus } from '../generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';
import { AI_MAX_ATTEMPTS, AiQueuePayload } from './queue/ai-queue.constants';

export interface AiJobRun {
  id: string;
  execution: number;
  attempts: number;
}

@Injectable()
export class AiJobLifecycleService {
  constructor(private readonly prisma: PrismaService) {}
  async claim(payload: AiQueuePayload, allowRecovery = false) {
    const jobs = await this.prisma.aiJob.updateManyAndReturn({
      where: {
        id: payload.aiJobId,
        execution: payload.execution,

        status: {
          in: allowRecovery
            ? [AiJobStatus.QUEUED, AiJobStatus.RUNNING]
            : [AiJobStatus.QUEUED],
        },

        attempts: {
          lt: AI_MAX_ATTEMPTS,
        },
      },
      data: {
        status: AiJobStatus.RUNNING,
        attempts: { increment: 1 },
        startedAt: new Date(),
        completedAt: null,
        errorCode: null,
      },
    });

    return jobs[0] ?? null;
  }
  async complete(
    run: AiJobRun,
    result: Prisma.InputJsonObject,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.aiJob.updateMany({
        where: this.runningScope(run),

        data: {
          status: AiJobStatus.SUCCEEDED,
          completedAt: new Date(),
          errorCode: null,
        },
      });

      if (updated.count !== 1) {
        return false;
      }

      await tx.aiSuggestion.create({
        data: {
          jobId: run.id,
          structuredResult: result,
        },
      });

      return true;
    });
  }
  async fail(run: AiJobRun, errorCode: string): Promise<boolean> {
    const updated = await this.prisma.aiJob.updateMany({
      where: this.runningScope(run),

      data: {
        status: AiJobStatus.FAILED,
        errorCode,
        completedAt: new Date(),
      },
    });

    return updated.count === 1;
  }
  async requeue(run: AiJobRun, errorCode: string): Promise<boolean> {
    const updated = await this.prisma.aiJob.updateMany({
      where: this.runningScope(run),
      data: {
        status: AiJobStatus.QUEUED,
        errorCode,
        completedAt: null,
      },
    });

    return updated.count === 1;
  }
  async getState(jobId: string) {
    return this.prisma.aiJob.findUnique({
      where: {
        id: jobId,
      },
      select: {
        status: true,
        execution: true,
      },
    });
  }
  private runningScope(run: AiJobRun): Prisma.AiJobWhereInput {
    return {
      id: run.id,
      execution: run.execution,
      attempts: run.attempts,
      status: AiJobStatus.RUNNING,
    };
  }
}
