import {
  Injectable,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import { Prisma } from '../generated/prisma/client';
import {
  ActivityAction,
  AiJobType,
  AiJobStatus,
  AiReviewStatus,
  TicketStatus,
} from '../generated/prisma/enums';
import { BadRequestException } from '@nestjs/common';
import { EditTriageDto } from './dto/edit-triage.dto';
import { AiJobAccessService, type AiJobActor } from './ai-job-access.service';
import { replyDraftOutputSchema } from '../ai/schemas/ai-output.schemas';
import { EditReplyDraftDto } from './dto/edit-reply-draft.dto';
import { triageOutputSchema } from '../ai/schemas/ai-output.schemas';

@Injectable()
export class AiSuggestionReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AiJobAccessService,
    private readonly activityService: ActivityService,
  ) {}
  async acceptTriage(suggestionId: string, user: AiJobActor) {
    return this.reviewTriage(suggestionId, user);
  }

  async editTriage(suggestionId: string, user: AiJobActor, dto: EditTriageDto) {
    return this.reviewTriage(suggestionId, user, dto);
  }
  async acceptReplyDraft(suggestionId: string, user: AiJobActor) {
    return this.reviewReplyDraft(suggestionId, user);
  }

  async editReplyDraft(
    suggestionId: string,
    user: AiJobActor,
    dto: EditReplyDraftDto,
  ) {
    return this.reviewReplyDraft(suggestionId, user, dto);
  }
  async acceptSuggestion(suggestionId: string, user: AiJobActor) {
    const suggestion = await this.prisma.aiSuggestion.findFirst({
      where: {
        id: suggestionId,
        ...this.access.buildSuggestionScope(user),
      },
      select: {
        job: {
          select: {
            type: true,
          },
        },
      },
    });

    if (!suggestion) {
      throw new NotFoundException('Suggestion not found');
    }

    switch (suggestion.job.type) {
      case AiJobType.TRIAGE:
        return this.acceptTriage(suggestionId, user);

      case AiJobType.REPLY_DRAFT:
        return this.acceptReplyDraft(suggestionId, user);

      default:
        throw new ConflictException('Unsupported suggestion type');
    }
  }
  async rejectSuggestion(suggestionId: string, user: AiJobActor) {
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

      if (suggestion.job.status !== AiJobStatus.SUCCEEDED) {
        throw new ConflictException('Invalid suggestion');
      }

      if (suggestion.reviewStatus !== AiReviewStatus.PENDING) {
        throw new ConflictException('Suggestion already reviewed');
      }

      if (suggestion.job.ticket.status === TicketStatus.CLOSED) {
        throw new ConflictException('Ticket is closed');
      }

      const result = await tx.aiSuggestion.updateMany({
        where: {
          id: suggestionId,
          reviewStatus: AiReviewStatus.PENDING,
          AND: [
            scope,
            {
              job: {
                is: {
                  status: AiJobStatus.SUCCEEDED,
                  ticket: {
                    is: {
                      status: { not: TicketStatus.CLOSED },
                    },
                  },
                },
              },
            },
          ],
        },
        data: {
          reviewStatus: AiReviewStatus.REJECTED,
          reviewedResult: Prisma.DbNull,
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
      });

      if (result.count !== 1) {
        throw new ConflictException('Suggestion has changed');
      }

      await this.activityService.record(tx, {
        ticketId: suggestion.job.ticketId,
        actorId: user.id,
        action: ActivityAction.AI_SUGGESTION_REVIEWED,
        metadata: {
          suggestionId,
          type: suggestion.job.type,
          reviewStatus: AiReviewStatus.REJECTED,
        },
      });

      return {
        id: suggestionId,
        reviewStatus: AiReviewStatus.REJECTED,
      };
    });
  }

  private async reviewTriage(
    suggestionId: string,
    user: AiJobActor,
    editedResult?: EditTriageDto,
  ) {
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

      const parsed = triageOutputSchema.safeParse(
        editedResult ?? suggestion.structuredResult,
      );

      if (!parsed.success) {
        if (editedResult !== undefined) {
          throw new BadRequestException('Invalid triage input');
        }

        throw new InternalServerErrorException('Invalid stored AI result');
      }

      const result = parsed.data;
      const reviewStatus =
        editedResult !== undefined
          ? AiReviewStatus.EDITED
          : AiReviewStatus.ACCEPTED;

      const review = await tx.aiSuggestion.updateMany({
        where: {
          id: suggestionId,
          reviewStatus: AiReviewStatus.PENDING,
          ...scope,
        },
        data: {
          reviewStatus,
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
          reviewStatus,
          previousCategory: ticket.category,
          newCategory: result.category,
          previousPriority: ticket.priority,
          newPriority: result.priority,
        },
      });

      return {
        id: suggestionId,
        reviewStatus,
        ticketId: ticket.id,
        reviewedResult: result,
      };
    });
  }

  private async reviewReplyDraft(
    suggestionId: string,
    user: AiJobActor,
    editedResult?: EditReplyDraftDto,
  ) {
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

      if (
        suggestion.job.type !== AiJobType.REPLY_DRAFT ||
        suggestion.job.status !== AiJobStatus.SUCCEEDED
      ) {
        throw new ConflictException('Invalid reply draft');
      }

      if (suggestion.reviewStatus !== AiReviewStatus.PENDING) {
        throw new ConflictException('Suggestion already reviewed');
      }

      if (suggestion.job.ticket.status === TicketStatus.CLOSED) {
        throw new ConflictException('Ticket is closed');
      }

      const parsed = replyDraftOutputSchema.safeParse(
        editedResult ?? suggestion.structuredResult,
      );

      if (!parsed.success) {
        if (editedResult !== undefined) {
          throw new BadRequestException('Invalid reply draft');
        }

        throw new InternalServerErrorException('Invalid stored reply draft');
      }

      const reviewStatus =
        editedResult !== undefined
          ? AiReviewStatus.EDITED
          : AiReviewStatus.ACCEPTED;

      const result = await tx.aiSuggestion.updateMany({
        where: {
          id: suggestionId,
          reviewStatus: AiReviewStatus.PENDING,
          AND: [
            scope,
            {
              job: {
                is: {
                  type: AiJobType.REPLY_DRAFT,
                  status: AiJobStatus.SUCCEEDED,
                  ticket: {
                    is: {
                      status: { not: TicketStatus.CLOSED },
                    },
                  },
                },
              },
            },
          ],
        },
        data: {
          reviewStatus,
          reviewedResult: parsed.data,
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
      });

      if (result.count !== 1) {
        throw new ConflictException('Suggestion has changed');
      }

      await this.activityService.record(tx, {
        ticketId: suggestion.job.ticketId,
        actorId: user.id,
        action: ActivityAction.AI_SUGGESTION_REVIEWED,
        metadata: {
          suggestionId,
          type: AiJobType.REPLY_DRAFT,
          reviewStatus,
        },
      });

      return {
        id: suggestionId,
        reviewStatus,
        reviewedResult: parsed.data,
      };
    });
  }
}
