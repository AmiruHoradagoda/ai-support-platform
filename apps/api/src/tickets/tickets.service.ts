import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';
import { ROLES } from '../auth/types/role';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { TicketPaginationDto } from './dto/ticket-pagination.dto';
import { ChangeTicketStatusDto } from './dto/change-ticket-status.dto';
import { TicketStatus } from '../generated/prisma/enums';
import { UpdateTicketClassificationDto } from './dto/update-ticket-classification.dto';

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async createTicket(customerId: string, dto: CreateTicketDto) {
    return await this.prisma.ticket.create({
      data: {
        customerId,
        subject: dto.subject,
        description: dto.description,
      },
    });
  }
  async listMyTickets(customerId: string, dto: TicketPaginationDto) {
    const { page, limit } = dto;

    const where = {
      customerId,
    };

    const [tickets, total] = await this.prisma.$transaction(
      async (tx) => {
        const tickets = await tx.ticket.findMany({
          where,

          skip: (page - 1) * limit,
          take: limit,

          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],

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
  async getTicket(ticketId: string, user: AuthenticatedUser) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    const canAccess =
      user.role === ROLES.ADMIN ||
      (user.role === ROLES.CUSTOMER && ticket.customerId === user.id) ||
      (user.role === ROLES.AGENT &&
        (ticket.assignedAgentId === null ||
          ticket.assignedAgentId === user.id));

    if (!canAccess) {
      throw new ForbiddenException('You do not have access to this ticket');
    }

    return ticket;
  }

  async claimTicket(ticketId: string, agentId: string) {
    const [ticket] = await this.prisma.ticket.updateManyAndReturn({
      where: { id: ticketId, assignedAgentId: null },
      data: { assignedAgentId: agentId },
    });

    if (ticket) {
      return ticket;
    }

    const existingTicket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true },
    });

    if (!existingTicket) {
      throw new NotFoundException('Ticket not found');
    }

    throw new ConflictException('Ticket is already assigned');
  }

  async assignTicket(ticketId: string, agentId: string) {
    const agent = await this.prisma.user.findUnique({
      where: { id: agentId },
      select: { role: true, active: true },
    });

    if (!agent || agent.role !== ROLES.AGENT || !agent.active) {
      throw new BadRequestException('Target must be an active agent');
    }

    const [ticket] = await this.prisma.ticket.updateManyAndReturn({
      where: { id: ticketId },
      data: { assignedAgentId: agentId },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    return ticket;
  }
  async changeTicketStatus(
    ticketId: string,
    dto: ChangeTicketStatusDto,
    user: AuthenticatedUser,
  ) {
    if (user.role !== ROLES.AGENT && user.role !== ROLES.ADMIN) {
      throw new ForbiddenException(
        'Only support staff can change ticket status',
      );
    }

    const ticket = await this.getTicket(ticketId, user);
    const transitions: Record<TicketStatus, readonly TicketStatus[]> = {
      OPEN: [TicketStatus.IN_PROGRESS],
      IN_PROGRESS: [TicketStatus.WAITING_FOR_CUSTOMER, TicketStatus.RESOLVED],
      WAITING_FOR_CUSTOMER: [TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED],
      RESOLVED: [TicketStatus.IN_PROGRESS, TicketStatus.CLOSED],
      CLOSED: [],
    };

    if (!transitions[ticket.status].includes(dto.status)) {
      throw new BadRequestException(
        `Cannot change ticket status from ${ticket.status} to ${dto.status}`,
      );
    }

    const [updatedTicket] = await this.prisma.ticket.updateManyAndReturn({
      where: {
        id: ticketId,
        status: ticket.status,
        assignedAgentId: ticket.assignedAgentId,
      },
      data: { status: dto.status },
    });

    if (!updatedTicket) {
      throw new ConflictException('Ticket changed; reload and try again');
    }

    return updatedTicket;
  }
  async updateTicketClassification(
    ticketId: string,
    dto: UpdateTicketClassificationDto,
    user: AuthenticatedUser,
  ) {
    if (user.role !== ROLES.AGENT && user.role !== ROLES.ADMIN) {
      throw new ForbiddenException(
        'Only support staff can update ticket classification',
      );
    }

    if (dto.category === undefined && dto.priority === undefined) {
      throw new BadRequestException('Provide a category or priority');
    }

    const ticket = await this.getTicket(ticketId, user);
    const [updatedTicket] = await this.prisma.ticket.updateManyAndReturn({
      where: {
        id: ticketId,
        assignedAgentId: ticket.assignedAgentId,
      },
      data: {
        category: dto.category,
        priority: dto.priority,
      },
    });

    if (!updatedTicket) {
      throw new ConflictException('Ticket changed; reload and try again');
    }

    return updatedTicket;
  }
}
