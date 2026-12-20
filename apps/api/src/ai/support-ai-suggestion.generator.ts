import type { AiSuggestionGenerator } from '../ai-jobs/ai-suggestion-generator';

import type { Prisma } from '../generated/prisma/client';

import { AiJobType } from '../generated/prisma/enums';

import type { TicketTriageService } from './triage/ticket-triage.service';

import type { ReplyDraftService } from './reply-draft/reply-draft.service';

import { AiGenerationError } from '../ai-jobs/ai-generation.error';

export class SupportAiSuggestionGenerator implements AiSuggestionGenerator {
  constructor(
    private readonly triageService: TicketTriageService,
    private readonly replyDraftService: ReplyDraftService,
  ) {}

  async generate(
    input: {
      ticketId: string;
      type: AiJobType;
    },
    signal: AbortSignal,
  ): Promise<Prisma.InputJsonObject> {
    switch (input.type) {
      case AiJobType.TRIAGE:
        return this.triageService.generate(input.ticketId, signal);

      case AiJobType.REPLY_DRAFT:
        return this.replyDraftService.generate(input.ticketId, signal);

      default:
        throw new AiGenerationError('AI_PROCESSING_FAILED', false);
    }
  }
}
