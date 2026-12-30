import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, ForbiddenException } from '@nestjs/common';

import { AiSuggestionReviewService } from './ai-suggestion-review.service';
import { AiJobAccessService } from './ai-job-access.service';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';

import {
  AiJobType,
  AiJobStatus,
  AiReviewStatus,
  TicketStatus,
  TicketCategory,
  TicketPriority,
} from '../generated/prisma/enums';

describe('AiSuggestionReviewService', () => {
  let service: AiSuggestionReviewService;
  let module: TestingModule;

  const tx = {
    aiSuggestion: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
    ticket: {
      updateMany: jest.fn(),
    },
  };

  const prismaMock = {
    $transaction: jest.fn(),
  };

  const activityMock = {
    record: jest.fn(),
  };

  const agent = {
    id: 'agent-1',
    role: 'AGENT',
  };

  const suggestionId = 'suggestion-1';

  const triageSuggestion = {
    id: suggestionId,
    reviewStatus: AiReviewStatus.PENDING,

    structuredResult: {
      summary: 'Customer cannot log in.',
      category: TicketCategory.ACCOUNT,
      priority: TicketPriority.NORMAL,
    },

    job: {
      type: AiJobType.TRIAGE,
      status: AiJobStatus.SUCCEEDED,
      ticketId: 'ticket-1',

      ticket: {
        id: 'ticket-1',
        status: TicketStatus.OPEN,
        category: TicketCategory.UNCATEGORIZED,
        priority: TicketPriority.NORMAL,
      },
    },
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    prismaMock.$transaction.mockImplementation(
      (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
    );

    tx.aiSuggestion.findFirst.mockResolvedValue(triageSuggestion);

    tx.aiSuggestion.updateMany.mockResolvedValue({
      count: 1,
    });

    tx.ticket.updateMany.mockResolvedValue({
      count: 1,
    });

    module = await Test.createTestingModule({
      providers: [
        AiSuggestionReviewService,
        AiJobAccessService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
        {
          provide: ActivityService,
          useValue: activityMock,
        },
      ],
    }).compile();

    service = module.get(AiSuggestionReviewService);
  });

  afterEach(async () => {
    await module.close();
  });

  describe('acceptTriage', () => {
    it('should accept triage and update ticket classification', async () => {
      // Act
      const result = await service.acceptTriage(suggestionId, agent);

      // Assert
      expect(result).toEqual({
        id: suggestionId,
        reviewStatus: AiReviewStatus.ACCEPTED,
        ticketId: 'ticket-1',
        reviewedResult: triageSuggestion.structuredResult,
      });

      const expectedData: unknown = expect.objectContaining({
        reviewStatus: AiReviewStatus.ACCEPTED,
        reviewedResult: triageSuggestion.structuredResult,
        reviewedById: agent.id,
      });

      expect(tx.aiSuggestion.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expectedData }),
      );

      expect(tx.ticket.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'ticket-1',
          assignedAgentId: agent.id,
          status: {
            not: TicketStatus.CLOSED,
          },
          category: TicketCategory.UNCATEGORIZED,
          priority: TicketPriority.NORMAL,
        },
        data: {
          category: TicketCategory.ACCOUNT,
          priority: TicketPriority.NORMAL,
        },
      });

      expect(activityMock.record).toHaveBeenCalledTimes(1);
    });

    it('should reject an already reviewed suggestion', async () => {
      tx.aiSuggestion.findFirst.mockResolvedValue({
        ...triageSuggestion,
        reviewStatus: AiReviewStatus.ACCEPTED,
      });

      await expect(service.acceptTriage(suggestionId, agent)).rejects.toThrow(
        ConflictException,
      );

      expect(tx.aiSuggestion.updateMany).not.toHaveBeenCalled();

      expect(tx.ticket.updateMany).not.toHaveBeenCalled();
    });

    it('should reject a suggestion changed by another review', async () => {
      tx.aiSuggestion.updateMany.mockResolvedValue({
        count: 0,
      });

      await expect(service.acceptTriage(suggestionId, agent)).rejects.toThrow(
        'Suggestion has changed',
      );

      expect(tx.ticket.updateMany).not.toHaveBeenCalled();

      expect(activityMock.record).not.toHaveBeenCalled();
    });

    it('should forbid a customer from reviewing triage', async () => {
      const customer = {
        id: 'customer-1',
        role: 'CUSTOMER',
      };

      await expect(
        service.acceptTriage(suggestionId, customer),
      ).rejects.toThrow(ForbiddenException);

      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('editReplyDraft', () => {
    it('should save the edited reply as the reviewed result', async () => {
      // Arrange
      tx.aiSuggestion.findFirst.mockResolvedValue({
        ...triageSuggestion,

        structuredResult: {
          draft: 'Please provide more information.',
        },

        job: {
          ...triageSuggestion.job,
          type: AiJobType.REPLY_DRAFT,
        },
      });

      const dto = {
        draft: 'Please try resetting your password.',
      };

      // Act
      const result = await service.editReplyDraft(suggestionId, agent, dto);

      // Assert
      expect(result).toEqual({
        id: suggestionId,
        reviewStatus: AiReviewStatus.EDITED,
        reviewedResult: dto,
      });

      const expectedData: unknown = expect.objectContaining({
        reviewStatus: AiReviewStatus.EDITED,
        reviewedResult: dto,
        reviewedById: agent.id,
      });

      expect(tx.aiSuggestion.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expectedData }),
      );

      expect(tx.ticket.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('rejectSuggestion', () => {
    it('should reject a pending suggestion without updating the ticket', async () => {
      const result = await service.rejectSuggestion(suggestionId, agent);

      expect(result).toEqual({
        id: suggestionId,
        reviewStatus: AiReviewStatus.REJECTED,
      });

      const expectedData: unknown = expect.objectContaining({
        reviewStatus: AiReviewStatus.REJECTED,
        reviewedById: agent.id,
      });

      expect(tx.aiSuggestion.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expectedData }),
      );

      expect(tx.ticket.updateMany).not.toHaveBeenCalled();

      expect(activityMock.record).toHaveBeenCalledTimes(1);
    });
  });
});
