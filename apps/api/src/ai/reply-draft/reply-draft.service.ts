import type { AiProvider } from '../providers/ai-provider.interface';

import type { ConversationContextService } from '../context/conversation-context.service';

import type { ReplyDraftOutput } from '../schemas/ai-output.schemas';

import { generateReplyDraft } from './generate-reply-draft';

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

    return generateReplyDraft(context, this.provider, signal);
  }
}
