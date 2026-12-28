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

import { TRIAGE_SYSTEM_INSTRUCTION } from './triage.prompt';

export type TriageInput = {
  subject: string;
  description: string;
};

export async function generateTriageSuggestion(
  input: TriageInput,
  provider: AiProvider,
  signal: AbortSignal,
): Promise<TriageOutput> {
  const subject = sanitizeAiText(input.subject, 200);

  const description = sanitizeAiText(input.description, 3000);

  const response = await provider.generateStructured(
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
