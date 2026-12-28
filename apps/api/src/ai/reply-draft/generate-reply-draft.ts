import type { AiProvider } from '../providers/ai-provider.interface';

import type { ConversationContext } from '../context/conversation-context';

import {
  replyDraftJsonSchema,
  replyDraftOutputSchema,
  type ReplyDraftOutput,
} from '../schemas/ai-output.schemas';

import { parseStructuredOutput } from '../schemas/parse-structured-output';

import { REPLY_DRAFT_SYSTEM_INSTRUCTION } from './reply-draft.prompt';

import { assertNoSensitiveOutput } from '../security/ai-text-sanitizer';

export async function generateReplyDraft(
  context: ConversationContext,
  provider: AiProvider,
  signal: AbortSignal,
): Promise<ReplyDraftOutput> {
  signal.throwIfAborted();

  const response = await provider.generateStructured(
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
