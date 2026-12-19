import type { AiProvider } from '../providers/ai-provider.interface';

import type { ConversationContextService } from '../context/conversation-context.service';

import {
  replyDraftJsonSchema,
  replyDraftOutputSchema,
  type ReplyDraftOutput,
} from '../schemas/ai-output.schemas';

import { parseStructuredOutput } from '../schemas/parse-structured-output';

import { REPLY_DRAFT_SYSTEM_INSTRUCTION } from './reply-draft.prompt';
import { assertNoSensitiveOutput } from '../security/ai-text-sanitizer';

export class ReplyDraftService {
  constructor(
    private readonly contextService: ConversationContextService,
    private readonly provider: AiProvider,
  ) {}

  async generate(
    ticketId: string,
    signal: AbortSignal,
  ): Promise<ReplyDraftOutput> {
    const context = await this.contextService.build(ticketId);

    signal.throwIfAborted();

    const response = await this.provider.generateStructured(
      {
        systemInstruction: REPLY_DRAFT_SYSTEM_INSTRUCTION,
        prompt: JSON.stringify(context),
        jsonSchema: replyDraftJsonSchema,
        maxOutputTokens: 2048,
      },
      signal,
    );

    const result = parseStructuredOutput(response.text, replyDraftOutputSchema);

    assertNoSensitiveOutput(result.draft);

    return result;
  }
}
