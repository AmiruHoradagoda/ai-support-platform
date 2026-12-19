import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { AiJobAccessService, type AiJobActor } from './ai-job-access.service';

import type { AiJobListDto } from './dto/ai-job-list.dto';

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
}
