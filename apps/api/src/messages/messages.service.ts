import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client';
import { ActivityAction, TicketStatus } from '../generated/prisma/enums';

import { TicketAccessService } from '../tickets/ticket-access.service';

import type { AuthenticatedUser } from '../auth/types/authenticated-user';
import { ActivityService } from '../activity/activity.service';
import { PrismaService } from '../prisma/prisma.service';
import { SendMessageDto } from './dto/send-message.dto';
import { MessageListDto } from './dto/message-list.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ticketAccess: TicketAccessService,
    private readonly activity: ActivityService,
    private readonly events: EventEmitter2,
  ) {}
  private readonly logger = new Logger(MessagesService.name);
  async sendMessage(
    ticketId: string,
    user: AuthenticatedUser,
    dto: SendMessageDto,
  ) {
    const message = await this.prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`
      SELECT id
      FROM "tickets"
      WHERE id = ${ticketId}::uuid
      FOR UPDATE
    `;

        await this.requireConversationAccess(tx, ticketId, user, 'write');

        const message = await tx.message.create({
          data: {
            ticketId,
            authorId: user.id,
            body: dto.body,
          },
          select: {
            id: true,
            ticketId: true,
            authorId: true,
            body: true,
            createdAt: true,
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });

        await this.activity.record(tx, {
          ticketId,
          actorId: user.id,
          action: ActivityAction.MESSAGE_SENT,
          metadata: {
            messageId: message.id,
          },
        });

        return message;
      },
      {
        isolationLevel: 'ReadCommitted',
      },
    );
    void this.events.emitAsync('message.created', message).catch(() => {
      this.logger.warn('Realtime message delivery failed');
    });

    return message;
  }

  async listMessages(
    ticketId: string,
    user: AuthenticatedUser,
    dto: MessageListDto,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        await this.requireConversationAccess(tx, ticketId, user, 'read');

        if (dto.cursor) {
          const cursorMessage = await tx.message.findFirst({
            where: {
              id: dto.cursor,
              ticketId,
            },
            select: {
              id: true,
            },
          });

          if (!cursorMessage) {
            throw new BadRequestException('Invalid message cursor');
          }
        }

        const messages = await tx.message.findMany({
          where: {
            ticketId,
          },

          ...(dto.cursor
            ? {
                cursor: { id: dto.cursor },
                skip: 1,
              }
            : {}),

          take: dto.limit + 1,

          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],

          select: {
            id: true,
            ticketId: true,
            body: true,
            createdAt: true,
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });

        const hasMore = messages.length > dto.limit;
        const data = messages.slice(0, dto.limit);

        return {
          data,
          meta: {
            hasMore,
            nextCursor: hasMore ? data[data.length - 1].id : null,
          },
        };
      },
      {
        isolationLevel: 'RepeatableRead',
      },
    );
  }

  async requireConversationAccess(
    tx: Prisma.TransactionClient,
    ticketId: string,
    user: AuthenticatedUser,
    operation: 'read' | 'write',
  ) {
    const scope =
      operation === 'read'
        ? this.ticketAccess.buildReadScope(user)
        : this.ticketAccess.buildConversationScope(user);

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

    if (operation === 'write' && ticket.status === TicketStatus.CLOSED) {
      throw new ConflictException('Ticket is closed');
    }

    return ticket;
  }
}
