import type { PrismaService } from '../../prisma/prisma.service';
import type { AiProvider } from '../providers/ai-provider.interface';

import {
  triageOutputSchema,
  triageJsonSchema,
  type TriageOutput,
} from '../schemas/ai-output.schemas';
import {
  assertNoSensitiveOutput,
  sanitizeAiText,
} from '../security/ai-text-sanitizer';
import { parseStructuredOutput } from '../schemas/parse-structured-output';

import { AiGenerationError } from '../../ai-jobs/ai-generation.error';

import { TRIAGE_SYSTEM_INSTRUCTION } from './triage.prompt';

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
    const subject = sanitizeAiText(ticket.subject, 200);

    const description = sanitizeAiText(ticket.description, 3000);
    const response = await this.provider.generateStructured(
      {
        systemInstruction: TRIAGE_SYSTEM_INSTRUCTION,
        prompt: JSON.stringify({
          subject: subject.text,
          description: description.text,
          contentTruncated: subject.truncated || description.truncated,
        }),
        jsonSchema: triageJsonSchema,
        maxOutputTokens: 1024,
      },
      signal,
    );

    const result = parseStructuredOutput(response.text, triageOutputSchema);

    assertNoSensitiveOutput(result.summary);

    return result;
  }
}
