import type { PrismaService } from '../../prisma/prisma.service';

import type { AiProvider } from '../providers/ai-provider.interface';

import type { TriageOutput } from '../schemas/ai-output.schemas';

import { AiGenerationError } from '../../ai-jobs/ai-generation.error';

import { generateTriageSuggestion } from './generate-triage-suggestion';

export class TicketTriageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: AiProvider,
  ) {}

  async generate(ticketId: string, signal: AbortSignal): Promise<TriageOutput> {
    const ticket = await this.prisma.ticket.findUnique({
      where: {
        id: ticketId,
      },
      select: {
        subject: true,
        description: true,
      },
    });

    if (!ticket) {
      throw new AiGenerationError('AI_PROCESSING_FAILED', false);
    }

    return generateTriageSuggestion(ticket, this.provider, signal);
  }
}
