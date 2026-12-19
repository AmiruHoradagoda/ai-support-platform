import {
  Injectable,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';

import {
  ActivityAction,
  AiJobType,
  AiJobStatus,
  AiReviewStatus,
  TicketStatus,
} from '../generated/prisma/enums';

import { AiJobAccessService, type AiJobActor } from './ai-job-access.service';

import { triageOutputSchema } from '../ai/schemas/ai-output.schemas';

@Injectable()
export class AiSuggestionReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AiJobAccessService,
    private readonly activityService: ActivityService,
  ) {}
  async acceptTriage(suggestionId: string, user: AiJobActor) {
    const scope = this.access.buildSuggestionScope(user);

    return this.prisma.$transaction(async (tx) => {
      const suggestion = await tx.aiSuggestion.findFirst({
        where: {
          id: suggestionId,
          ...scope,
        },
        include: {
          job: {
            include: {
              ticket: true,
            },
          },
        },
      });

      if (!suggestion) {
        throw new NotFoundException('Suggestion not found');
      }

      const { job } = suggestion;
      const { ticket } = job;

      if (
        job.type !== AiJobType.TRIAGE ||
        job.status !== AiJobStatus.SUCCEEDED
      ) {
        throw new ConflictException('Invalid triage suggestion');
      }

      if (suggestion.reviewStatus !== AiReviewStatus.PENDING) {
        throw new ConflictException('Suggestion already reviewed');
      }

      if (ticket.status === TicketStatus.CLOSED) {
        throw new ConflictException('Ticket is closed');
      }

      const parsed = triageOutputSchema.safeParse(suggestion.structuredResult);

      if (!parsed.success) {
        throw new InternalServerErrorException('Invalid stored AI result');
      }

      const result = parsed.data;

      const review = await tx.aiSuggestion.updateMany({
        where: {
          id: suggestionId,
          reviewStatus: AiReviewStatus.PENDING,
          ...scope,
        },
        data: {
          reviewStatus: AiReviewStatus.ACCEPTED,
          reviewedResult: result,
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
      });

      if (review.count !== 1) {
        throw new ConflictException('Suggestion has changed');
      }

      const updatedTicket = await tx.ticket.updateMany({
        where: {
          id: ticket.id,
          ...this.access.buildTicketScope(user),
          status: { not: TicketStatus.CLOSED },
          category: ticket.category,
          priority: ticket.priority,
        },
        data: {
          category: result.category,
          priority: result.priority,
        },
      });

      if (updatedTicket.count !== 1) {
        throw new ConflictException('Ticket has changed');
      }

      await this.activityService.record(tx, {
        ticketId: ticket.id,
        actorId: user.id,
        action: ActivityAction.AI_SUGGESTION_REVIEWED,
        metadata: {
          suggestionId,
          reviewStatus: AiReviewStatus.ACCEPTED,
          previousCategory: ticket.category,
          newCategory: result.category,
          previousPriority: ticket.priority,
          newPriority: result.priority,
        },
      });

      return {
        id: suggestionId,
        reviewStatus: AiReviewStatus.ACCEPTED,
        ticketId: ticket.id,
        reviewedResult: result,
      };
    });
  }
}
