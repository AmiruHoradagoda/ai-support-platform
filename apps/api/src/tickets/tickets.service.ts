import {
  BadRequestException,
  ConflictException,
  // ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';
import { ROLES } from '../auth/types/role';
import { PrismaService } from '../prisma/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { ActivityAction, TicketStatus } from '../generated/prisma/enums';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketClassificationDto } from './dto/update-ticket-classification.dto';
import { TicketListDto, TicketQueueDto } from './dto/ticket-list.dto';
import { TicketAccessService } from './ticket-access.service';
import { ActivityService } from '../activity/activity.service';
import { AssignTicketDto } from './dto/assign-ticket.dto';
import { TICKET_STATUS_TRANSITIONS } from './ticket-status-transitions';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Logger } from '@nestjs/common';
import type { TicketStatusChangedEvent } from './events/ticket-status-changed.event';
import type { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';
import { AiJobType } from '../generated/prisma/enums';
@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly ticketAccess: TicketAccessService,
    private readonly activityService: ActivityService,
    private readonly events: EventEmitter2,
  ) {}

  async createTicket(customerId: string, dto: CreateTicketDto) {
    return this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.create({
        data: {
          customerId,
          subject: dto.subject,
          description: dto.description,
        },
      });
      await tx.aiJob.create({
        data: {
          ticketId: ticket.id,
          type: AiJobType.TRIAGE,
          requestedById: null,
        },
      });
      await this.activityService.record(tx, {
        ticketId: ticket.id,
        actorId: customerId,
        action: ActivityAction.TICKET_CREATED,
        metadata: {
          status: ticket.status,
        },
      });

      return ticket;
    });
  }
  async listMyTickets(customerId: string, dto: TicketListDto) {
    const { page, limit } = dto;

    const where: Prisma.TicketWhereInput = {
      ...this.buildTicketFilters(dto),
      customerId,
    };

    const [tickets, total] = await this.prisma.$transaction(
      async (tx) => {
        const tickets = await tx.ticket.findMany({
          where,

          skip: (page - 1) * limit,
          take: limit,

          orderBy: this.buildTicketOrder(dto),
          select: {
            id: true,
            subject: true,
            status: true,
            priority: true,
            category: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        const total = await tx.ticket.count({ where });

        return [tickets, total] as const;
      },
      {
        isolationLevel: 'RepeatableRead',
      },
    );

    return {
      data: tickets,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async listTicketQueue(dto: TicketQueueDto) {
    const { page, limit } = dto;
    const where = this.buildTicketFilters(dto);
    if (dto.assignment === 'unassigned') {
      where.assignedAgentId = null;
    }

    if (dto.assignment === 'assigned') {
      where.assignedAgentId = {
        not: null,
      };
    }
    const [tickets, total] = await this.prisma.$transaction(
      async (tx) => {
        const tickets = await tx.ticket.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: this.buildTicketOrder(dto),

          select: {
            id: true,
            subject: true,
            status: true,
            priority: true,
            category: true,
            createdAt: true,
            updatedAt: true,

            customer: {
              select: {
                id: true,
                name: true,
              },
            },

            assignedAgent: {
              select: {
                id: true,
                name: true,
                active: true,
              },
            },
          },
        });

        const total = await tx.ticket.count({ where });

        return [tickets, total] as const;
      },
      {
        isolationLevel: 'RepeatableRead',
      },
    );

    return {
      data: tickets,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async getTicketDetails(ticketId: string, user: AuthenticatedUser) {
    const where: Prisma.TicketWhereInput = {
      id: ticketId,
      ...this.ticketAccess.buildReadScope(user),
    };

    const ticket = await this.prisma.ticket.findFirst({
      where,
      select: {
        id: true,
        customerId: true,
        assignedAgentId: true,
        subject: true,
        description: true,
        status: true,
        priority: true,
        category: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    return ticket;
  }

  async claimTicket(ticketId: string, agentId: string) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.ticket.updateMany({
        where: {
          id: ticketId,
          assignedAgentId: null,
          status: {
            not: TicketStatus.CLOSED,
          },
        },
        data: {
          assignedAgentId: agentId,
        },
      });

      if (result.count === 0) {
        const ticket = await tx.ticket.findUnique({
          where: { id: ticketId },
          select: { id: true },
        });

        if (!ticket) {
          throw new NotFoundException('Ticket not found');
        }

        throw new ConflictException(
          'Ticket is no longer available for claiming',
        );
      }

      await this.activityService.record(tx, {
        ticketId,
        actorId: agentId,
        action: ActivityAction.TICKET_CLAIMED,
        metadata: {
          previousAgentId: null,
          newAgentId: agentId,
        },
      });

      return {
        id: ticketId,
        assignedAgentId: agentId,
      };
    });
  }

  async assignTicket(ticketId: string, adminId: string, dto: AssignTicketDto) {
    return this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findUnique({
        where: { id: ticketId },
      });

      if (!ticket) {
        throw new NotFoundException('Ticket not found');
      }

      if (ticket.status === TicketStatus.CLOSED) {
        throw new ConflictException('Ticket is closed');
      }

      const agent = await tx.user.findFirst({
        where: {
          id: dto.agentId,
          role: ROLES.AGENT,
          active: true,
        },
        select: { id: true },
      });

      if (!agent) {
        throw new BadRequestException('An active agent is required');
      }

      if (ticket.assignedAgentId === agent.id) {
        return {
          id: ticketId,
          assignedAgentId: agent.id,
        };
      }

      const result = await tx.ticket.updateMany({
        where: {
          id: ticketId,
          assignedAgentId: ticket.assignedAgentId,
          status: { not: TicketStatus.CLOSED },
        },
        data: {
          assignedAgentId: agent.id,
        },
      });

      if (result.count === 0) {
        throw new ConflictException('Ticket has changed. Please try again.');
      }

      await this.activityService.record(tx, {
        ticketId,
        actorId: adminId,
        action:
          ticket.assignedAgentId === null
            ? ActivityAction.TICKET_ASSIGNED
            : ActivityAction.TICKET_REASSIGNED,
        metadata: {
          previousAgentId: ticket.assignedAgentId,
          newAgentId: agent.id,
        },
      });

      return {
        id: ticketId,
        assignedAgentId: agent.id,
      };
    });
  }

  async updateTicketStatus(
    ticketId: string,
    user: AuthenticatedUser,
    dto: UpdateTicketStatusDto,
  ) {
    const scope = this.ticketAccess.buildManagementScope(user);

    const updatedTicket = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: {
          id: ticketId,
          ...scope,
        },
      });

      if (!ticket) {
        throw new NotFoundException('Ticket not found');
      }

      const allowedStatuses = TICKET_STATUS_TRANSITIONS[ticket.status];

      if (!allowedStatuses.includes(dto.status)) {
        throw new ConflictException(
          `Cannot transition from ${ticket.status} to ${dto.status}`,
        );
      }

      const [updated] = await tx.ticket.updateManyAndReturn({
        where: {
          id: ticketId,
          ...scope,
          status: ticket.status,
        },
        data: {
          status: dto.status,
        },
        select: {
          id: true,
          status: true,
          updatedAt: true,
        },
      });

      if (!updated) {
        throw new ConflictException('Ticket has changed. Please try again.');
      }

      await this.activityService.record(tx, {
        ticketId,
        actorId: user.id,
        action: ActivityAction.TICKET_STATUS_CHANGED,
        metadata: {
          previousStatus: ticket.status,
          newStatus: dto.status,
        },
      });

      return updated;
    });
    const event: TicketStatusChangedEvent = {
      ticketId: updatedTicket.id,
      status: updatedTicket.status,
      updatedAt: updatedTicket.updatedAt,
    };

    void this.events.emitAsync('ticket.status.changed', event).catch(() => {
      this.logger.warn('Realtime status update failed');
    });

    return updatedTicket;
  }

  async updateTicketClassification(
    ticketId: string,
    user: AuthenticatedUser,
    dto: UpdateTicketClassificationDto,
  ) {
    if (dto.priority === undefined && dto.category === undefined) {
      throw new BadRequestException('Provide priority or category');
    }

    const scope = this.ticketAccess.buildManagementScope(user);

    return this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: {
          id: ticketId,
          ...scope,
        },
      });

      if (!ticket) {
        throw new NotFoundException('Ticket not found');
      }

      if (ticket.status === TicketStatus.CLOSED) {
        throw new ConflictException('Ticket is closed');
      }

      const newPriority = dto.priority ?? ticket.priority;
      const newCategory = dto.category ?? ticket.category;

      if (newPriority === ticket.priority && newCategory === ticket.category) {
        return {
          id: ticketId,
          priority: ticket.priority,
          category: ticket.category,
        };
      }

      const result = await tx.ticket.updateMany({
        where: {
          id: ticketId,
          ...scope,
          priority: ticket.priority,
          category: ticket.category,
          status: { not: TicketStatus.CLOSED },
        },
        data: {
          priority: newPriority,
          category: newCategory,
        },
      });

      if (result.count === 0) {
        throw new ConflictException('Ticket has changed. Please try again.');
      }

      await this.activityService.record(tx, {
        ticketId,
        actorId: user.id,
        action: ActivityAction.TICKET_CLASSIFICATION_CHANGED,
        metadata: {
          previousPriority: ticket.priority,
          newPriority,
          previousCategory: ticket.category,
          newCategory,
        },
      });

      return {
        id: ticketId,
        priority: newPriority,
        category: newCategory,
      };
    });
  }
  //helper methods

  private buildTicketFilters(dto: TicketListDto): Prisma.TicketWhereInput {
    const where: Prisma.TicketWhereInput = {};

    if (dto.status) {
      where.status = dto.status;
    }

    if (dto.priority) {
      where.priority = dto.priority;
    }

    if (dto.category) {
      where.category = dto.category;
    }

    if (dto.search) {
      const search = dto.search.replace(/[\\%_]/g, '\\$&');

      where.OR = [
        {
          subject: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];

      const isUUID =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          dto.search,
        );

      if (isUUID) {
        where.OR.push({
          id: dto.search,
        });
      }
    }

    return where;
  }
  private buildTicketOrder(
    dto: TicketListDto,
  ): Prisma.TicketOrderByWithRelationInput[] {
    return [
      {
        [dto.sortBy]: dto.sortOrder,
      },
      {
        id: 'asc',
      },
    ];
  }
}
