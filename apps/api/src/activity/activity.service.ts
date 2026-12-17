import { Injectable, NotFoundException } from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client';
import type { RecordActivityInput } from './types/record-activity-input';
import { PrismaService } from '../prisma/prisma.service';
import { TicketPaginationDto } from '../tickets/dto/ticket-pagination.dto';

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}
  async record(tx: Prisma.TransactionClient, input: RecordActivityInput) {
    return tx.activityLog.create({
      data: {
        ticketId: input.ticketId,
        actorId: input.actorId,
        action: input.action,
        metadata: input.metadata ?? {},
      },
    });
  }

  async getTicketActivities(ticketId: string, dto: TicketPaginationDto) {
    const { page, limit } = dto;

    const [activities, total] = await this.prisma.$transaction(
      async (tx) => {
        const ticket = await tx.ticket.findUnique({
          where: { id: ticketId },
          select: { id: true },
        });

        if (!ticket) {
          throw new NotFoundException('Ticket not found');
        }

        const where = { ticketId };

        const activities = await tx.activityLog.findMany({
          where,

          skip: (page - 1) * limit,
          take: limit,

          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],

          select: {
            id: true,
            action: true,
            metadata: true,
            createdAt: true,

            actor: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });

        const total = await tx.activityLog.count({
          where,
        });

        return [activities, total] as const;
      },
      {
        isolationLevel: 'RepeatableRead',
      },
    );

    return {
      data: activities,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
