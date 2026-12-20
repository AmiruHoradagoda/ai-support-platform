import type { PrismaService } from '../prisma/prisma.service';

import { loadAiConfig } from './ai.config';
import { createGeminiClient } from './providers/gemini.client';
import { GeminiProvider } from './providers/gemini.provider';
import { TicketTriageService } from './triage/ticket-triage.service';
import { ConversationContextService } from './context/conversation-context.service';
import { ReplyDraftService } from './reply-draft/reply-draft.service';
import { SupportAiSuggestionGenerator } from './support-ai-suggestion.generator';

export function createAiSuggestionGenerator(
  prisma: PrismaService,
): SupportAiSuggestionGenerator {
  const config = loadAiConfig();

  const provider = new GeminiProvider(createGeminiClient(config), config.model);

  const triageService = new TicketTriageService(prisma, provider);

  const contextService = new ConversationContextService(prisma);

  const replyDraftService = new ReplyDraftService(contextService, provider);

  return new SupportAiSuggestionGenerator(triageService, replyDraftService);
}
