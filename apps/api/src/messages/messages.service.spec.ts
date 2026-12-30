import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { MessagesService } from './messages.service';
import { PrismaService } from '../prisma/prisma.service';
import { TicketAccessService } from '../tickets/ticket-access.service';
import { ActivityService } from '../activity/activity.service';
import { ROLES } from '../auth/types/role';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';
import { ActivityAction, TicketStatus } from '../generated/prisma/enums';

describe('MessagesService', () => {
  let service: MessagesService;
  let module: TestingModule;

  const tx = {
    $queryRaw: jest.fn(),

    ticket: {
      findFirst: jest.fn(),
    },

    message: {
      create: jest.fn(),
    },
  };

  const prismaMock = {
    $transaction: jest.fn(),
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

    tx.$queryRaw.mockResolvedValue([]);

    eventsMock.emitAsync.mockResolvedValue([]);

    module = await Test.createTestingModule({
      providers: [
        MessagesService,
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

    service = module.get(MessagesService);
  });

  afterEach(async () => {
    await module.close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendMessage', () => {
    const ticketId = 'ticket-1';

    const user: AuthenticatedUser = {
      id: 'customer-1',
      name: 'Test Customer',
      email: 'customer@example.invalid',
      role: ROLES.CUSTOMER,
      active: true,
    };

    const dto = {
      body: 'I still cannot log in.',
    };

    const message = {
      id: 'message-1',
      ticketId,
      authorId: user.id,
      body: dto.body,
      createdAt: new Date('2026-12-01T00:00:00Z'),
      author: {
        id: user.id,
        name: user.name,
      },
    };

    beforeEach(() => {
      tx.ticket.findFirst.mockResolvedValue({
        id: ticketId,
        status: TicketStatus.OPEN,
      });

      tx.message.create.mockResolvedValue(message);
    });

    it('should save a message, record activity and emit an event', async () => {
      const result = await service.sendMessage(ticketId, user, dto);

      expect(result).toEqual(message);

      expect(tx.ticket.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: ticketId,
            customerId: user.id,
          },
        }),
      );

      expect(tx.message.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            ticketId,
            authorId: user.id,
            body: dto.body,
          },
        }),
      );

      expect(activityMock.record).toHaveBeenCalledWith(tx, {
        ticketId,
        actorId: user.id,
        action: ActivityAction.MESSAGE_SENT,
        metadata: {
          messageId: message.id,
        },
      });

      expect(eventsMock.emitAsync).toHaveBeenCalledWith(
        'message.created',
        message,
      );
    });

    it('should reject messages for an inaccessible ticket', async () => {
      tx.ticket.findFirst.mockResolvedValue(null);

      await expect(service.sendMessage(ticketId, user, dto)).rejects.toThrow(
        NotFoundException,
      );

      expect(tx.message.create).not.toHaveBeenCalled();

      expect(eventsMock.emitAsync).not.toHaveBeenCalled();
    });

    it('should reject messages for a closed ticket', async () => {
      tx.ticket.findFirst.mockResolvedValue({
        id: ticketId,
        status: TicketStatus.CLOSED,
      });

      await expect(service.sendMessage(ticketId, user, dto)).rejects.toThrow(
        ConflictException,
      );

      expect(tx.message.create).not.toHaveBeenCalled();

      expect(eventsMock.emitAsync).not.toHaveBeenCalled();
    });

    it('should not emit an event when message creation fails', async () => {
      tx.message.create.mockRejectedValue(new Error('Database write failed'));

      await expect(service.sendMessage(ticketId, user, dto)).rejects.toThrow(
        'Database write failed',
      );

      expect(activityMock.record).not.toHaveBeenCalled();

      expect(eventsMock.emitAsync).not.toHaveBeenCalled();
    });

    it('should return the saved message when realtime delivery fails', async () => {
      eventsMock.emitAsync.mockRejectedValue(
        new Error('Realtime delivery failed'),
      );

      const result = await service.sendMessage(ticketId, user, dto);

      expect(result).toEqual(message);

      expect(eventsMock.emitAsync).toHaveBeenCalledTimes(1);
    });
  });
});
