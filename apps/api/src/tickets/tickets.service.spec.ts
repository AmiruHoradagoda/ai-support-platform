import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { TicketsService } from './tickets.service';
import { TicketAccessService } from './ticket-access.service';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import {
  ActivityAction,
  AiJobType,
  TicketStatus,
} from '../generated/prisma/enums';
import { AuthenticatedUser } from '../auth/types/authenticated-user';
import { ROLES } from '../auth/types/role';

describe('TicketsService', () => {
  let service: TicketsService;
  let module: TestingModule;

  const tx = {
    ticket: {
      create: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
    },
    aiJob: {
      create: jest.fn(),
    },
  };

  const prismaMock = {
    $transaction: jest.fn(),
    ticket: {
      findFirst: jest.fn(),
    },
  };

  const activityMock = {
    record: jest.fn(),
  };

  const eventsMock = {
    emitAsync: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    prismaMock.$transaction.mockImplementation(
      (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
    );

    module = await Test.createTestingModule({
      providers: [
        TicketsService,
        TicketAccessService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
        {
          provide: ActivityService,
          useValue: activityMock,
        },
        {
          provide: EventEmitter2,
          useValue: eventsMock,
        },
      ],
    }).compile();

    service = module.get(TicketsService);
  });

  afterEach(async () => {
    await module.close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createTicket', () => {
    const customerId = 'customer-1';

    const dto = {
      subject: 'Login issue',
      description: 'Cannot access my account',
    };

    const ticket = {
      id: 'ticket-1',
      customerId,
      ...dto,
      status: TicketStatus.OPEN,
    };

    it('should create a ticket, triage job and activity log', async () => {
      // Arrange
      tx.ticket.create.mockResolvedValue(ticket);

      tx.aiJob.create.mockResolvedValue({
        id: 'job-1',
      });

      // Act
      const result = await service.createTicket(customerId, dto);

      // Assert
      expect(result).toEqual(ticket);

      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);

      expect(tx.ticket.create).toHaveBeenCalledWith({
        data: {
          customerId,
          subject: dto.subject,
          description: dto.description,
        },
      });

      expect(tx.aiJob.create).toHaveBeenCalledWith({
        data: {
          ticketId: ticket.id,
          type: AiJobType.TRIAGE,
          requestedById: null,
        },
      });

      expect(activityMock.record).toHaveBeenCalledWith(tx, {
        ticketId: ticket.id,
        actorId: customerId,
        action: ActivityAction.TICKET_CREATED,
        metadata: {
          status: TicketStatus.OPEN,
        },
      });
    });

    it('should not create a triage job when ticket creation fails', async () => {
      // Arrange
      tx.ticket.create.mockRejectedValue(new Error('Database unavailable'));

      // Act & Assert
      await expect(service.createTicket(customerId, dto)).rejects.toThrow(
        'Database unavailable',
      );

      expect(tx.aiJob.create).not.toHaveBeenCalled();

      expect(activityMock.record).not.toHaveBeenCalled();
    });

    it('should not record activity when triage job creation fails', async () => {
      // Arrange
      tx.ticket.create.mockResolvedValue(ticket);

      tx.aiJob.create.mockRejectedValue(new Error('AI job creation failed'));

      // Act & Assert
      await expect(service.createTicket(customerId, dto)).rejects.toThrow(
        'AI job creation failed',
      );

      expect(activityMock.record).not.toHaveBeenCalled();
    });
  });
  describe('getTicketDetails', () => {
    const user: AuthenticatedUser = {
      id: 'customer-1',
      name: 'Test Customer',
      email: 'customer@example.invalid',
      role: ROLES.CUSTOMER,
      active: true,
    };

    const ticketId = 'ticket-1';

    it('should return a ticket within the customer scope', async () => {
      // Arrange
      const ticket = {
        id: ticketId,
        customerId: user.id,
        subject: 'Login issue',
        status: TicketStatus.OPEN,
      };

      prismaMock.ticket.findFirst.mockResolvedValue(ticket);

      // Act
      const result = await service.getTicketDetails(ticketId, user);

      // Assert
      expect(result).toEqual(ticket);

      expect(prismaMock.ticket.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: ticketId,
            customerId: user.id,
          },
        }),
      );
    });

    it('should throw NotFoundException for an unavailable ticket', async () => {
      // Arrange
      prismaMock.ticket.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getTicketDetails(ticketId, user)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
  describe('claimTicket', () => {
    const ticketId = 'ticket-1';
    const agentId = 'agent-1';

    it('should assign an available ticket to the agent', async () => {
      // Arrange
      tx.ticket.updateMany.mockResolvedValue({
        count: 1,
      });

      // Act
      const result = await service.claimTicket(ticketId, agentId);

      // Assert
      expect(result).toEqual({
        id: ticketId,
        assignedAgentId: agentId,
      });

      expect(tx.ticket.updateMany).toHaveBeenCalledWith({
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

      expect(activityMock.record).toHaveBeenCalledWith(tx, {
        ticketId,
        actorId: agentId,
        action: ActivityAction.TICKET_CLAIMED,
        metadata: {
          previousAgentId: null,
          newAgentId: agentId,
        },
      });

      expect(tx.ticket.findUnique).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when ticket does not exist', async () => {
      // Arrange
      tx.ticket.updateMany.mockResolvedValue({
        count: 0,
      });

      tx.ticket.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.claimTicket(ticketId, agentId)).rejects.toThrow(
        NotFoundException,
      );

      expect(activityMock.record).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when an existing ticket cannot be claimed', async () => {
      // Arrange
      tx.ticket.updateMany.mockResolvedValue({
        count: 0,
      });

      tx.ticket.findUnique.mockResolvedValue({
        id: ticketId,
      });

      // Act & Assert
      await expect(service.claimTicket(ticketId, agentId)).rejects.toThrow(
        ConflictException,
      );

      expect(activityMock.record).not.toHaveBeenCalled();
    });
  });
});
