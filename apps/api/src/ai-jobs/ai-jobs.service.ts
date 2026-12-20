import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { AiJobAccessService, type AiJobActor } from './ai-job-access.service';

import type { AiJobListDto } from './dto/ai-job-list.dto';
import { ConflictException, HttpException, HttpStatus } from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';

import {
  AiJobStatus,
  AiJobType,
  TicketStatus,
} from '../generated/prisma/enums';
import {
  AI_MANUAL_RETRY_COOLDOWN_MS,
  AI_MAX_EXECUTIONS,
} from './ai-job.constants';
import { AiSuggestionListDto } from './dto/ai-suggestion-list.dto';
@Injectable()
export class AiJobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AiJobAccessService,
  ) {}

  async listTicketJobs(ticketId: string, user: AiJobActor, dto: AiJobListDto) {
    const { page, limit } = dto;

    const scope = this.access.buildTicketScope(user);

    const ticket = await this.prisma.$transaction(
      (tx) =>
        tx.ticket.findFirst({
          where: {
            id: ticketId,
            ...scope,
          },

          select: {
            aiJobs: {
              skip: (page - 1) * limit,
              take: limit + 1,

              orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],

              select: {
                id: true,
                type: true,
                status: true,
                execution: true,
                attempts: true,
                errorCode: true,
                createdAt: true,
                startedAt: true,
                completedAt: true,
              },
            },
          },
        }),
      {
        isolationLevel: 'RepeatableRead',
      },
    );

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    return {
      data: ticket.aiJobs.slice(0, limit),

      meta: {
        page,
        limit,
        hasMore: ticket.aiJobs.length > limit,
      },
    };
  }
  async getJobDetails(jobId: string, user: AiJobActor) {
    const scope = this.access.buildJobScope(user);

    const job = await this.prisma.aiJob.findFirst({
      where: {
        id: jobId,
        ...scope,
      },

      select: {
        id: true,
        ticketId: true,
        type: true,
        status: true,
        execution: true,
        attempts: true,
        errorCode: true,
        createdAt: true,
        updatedAt: true,
        startedAt: true,
        completedAt: true,

        suggestion: {
          select: {
            id: true,
            reviewStatus: true,
          },
        },
      },
    });

    if (!job) {
      throw new NotFoundException('AI job not found');
    }

    return job;
  }

  async requestReplyDraft(ticketId: string, user: AiJobActor) {
    const scope = this.access.buildTicketScope(user);

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const ticket = await tx.ticket.findFirst({
            where: {
              id: ticketId,
              ...scope,
            },

            select: {
              id: true,
              status: true,
            },
          });

          if (!ticket) {
            throw new NotFoundException('Ticket not found');
          }

          if (ticket.status === TicketStatus.CLOSED) {
            throw new ConflictException(
              'Cannot generate a draft for a closed ticket',
            );
          }

          const existingJob = await tx.aiJob.findFirst({
            where: {
              ticketId,

              type: AiJobType.REPLY_DRAFT,

              status: {
                in: [AiJobStatus.QUEUED, AiJobStatus.RUNNING],
              },
            },
          });

          if (existingJob) {
            throw new ConflictException('A reply draft job is already active');
          }

          const recentRequests = await tx.aiJob.count({
            where: {
              requestedById: user.id,
              type: AiJobType.REPLY_DRAFT,

              createdAt: {
                gte: new Date(Date.now() - 60_000),
              },
            },
          });

          if (recentRequests >= 5) {
            throw new HttpException(
              'Too many AI draft requests',
              HttpStatus.TOO_MANY_REQUESTS,
            );
          }

          return tx.aiJob.create({
            data: {
              ticketId,
              requestedById: user.id,
              type: AiJobType.REPLY_DRAFT,
            },

            select: {
              id: true,
              ticketId: true,
              type: true,
              status: true,
              createdAt: true,
            },
          });
        },

        {
          isolationLevel: 'Serializable',
        },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('A conflicting AI job already exists');
        }

        if (error.code === 'P2034') {
          throw new ConflictException(
            'Concurrent request detected; please retry',
          );
        }
      }

      throw error;
    }
  }
  async retryJob(jobId: string, user: AiJobActor) {
    const scope = this.access.buildJobScope(user);

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const job = await tx.aiJob.findFirst({
            where: {
              id: jobId,
              ...scope,
            },
            include: {
              ticket: {
                select: {
                  status: true,
                },
              },
              suggestion: {
                select: {
                  id: true,
                },
              },
            },
          });

          if (!job) {
            throw new NotFoundException('AI job not found');
          }

          if (job.status !== AiJobStatus.FAILED) {
            throw new ConflictException('Only failed jobs can be retried');
          }

          if (job.ticket.status === TicketStatus.CLOSED) {
            throw new ConflictException(
              'Cannot retry a job for a closed ticket',
            );
          }

          if (job.suggestion) {
            throw new ConflictException(
              'A suggestion already exists for this job',
            );
          }

          if (job.execution >= AI_MAX_EXECUTIONS) {
            throw new ConflictException('Maximum execution limit reached');
          }

          const lastCompletedAt = job.completedAt ?? job.updatedAt;

          if (
            Date.now() - lastCompletedAt.getTime() <
            AI_MANUAL_RETRY_COOLDOWN_MS
          ) {
            throw new HttpException(
              'Please wait before retrying',
              HttpStatus.TOO_MANY_REQUESTS,
            );
          }

          const jobs = await tx.aiJob.updateManyAndReturn({
            where: {
              id: jobId,
              execution: job.execution,
              status: AiJobStatus.FAILED,
              ...scope,
            },

            data: {
              status: AiJobStatus.QUEUED,
              execution: {
                increment: 1,
              },
              attempts: 0,
              errorCode: null,
              startedAt: null,
              completedAt: null,
            },

            select: {
              id: true,
              ticketId: true,
              type: true,
              status: true,
              execution: true,
              attempts: true,
            },
          });

          if (jobs.length !== 1) {
            throw new ConflictException('AI job state has changed');
          }

          return jobs[0];
        },
        {
          isolationLevel: 'Serializable',
        },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Another AI job is already active');
        }

        if (error.code === 'P2034') {
          throw new ConflictException(
            'Concurrent retry detected; please retry',
          );
        }
      }

      throw error;
    }
  }

  async listTicketSuggestions(
    ticketId: string,
    user: AiJobActor,
    dto: AiSuggestionListDto,
  ) {
    const { page, limit, type } = dto;

    const scope = this.access.buildTicketScope(user);

    const suggestions = await this.prisma.$transaction(
      async (tx) => {
        const ticket = await tx.ticket.findFirst({
          where: {
            id: ticketId,
            ...scope,
          },
          select: {
            id: true,
          },
        });

        if (!ticket) {
          throw new NotFoundException('Ticket not found');
        }

        return tx.aiSuggestion.findMany({
          where: {
            job: {
              is: {
                ticketId,
                status: AiJobStatus.SUCCEEDED,

                ...(type ? { type } : {}),

                ticket: {
                  is: scope,
                },
              },
            },
          },

          skip: (page - 1) * limit,
          take: limit + 1,

          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],

          select: {
            id: true,
            jobId: true,
            structuredResult: true,
            reviewedResult: true,
            reviewStatus: true,
            reviewedAt: true,
            createdAt: true,

            job: {
              select: {
                type: true,
                execution: true,
              },
            },
            sentMessage: {
              select: {
                id: true,
                createdAt: true,
              },
            },
          },
        });
      },
      {
        isolationLevel: 'RepeatableRead',
      },
    );

    return {
      data: suggestions.slice(0, limit),

      meta: {
        page,
        limit,
        hasMore: suggestions.length > limit,
      },
    };
  }
}
