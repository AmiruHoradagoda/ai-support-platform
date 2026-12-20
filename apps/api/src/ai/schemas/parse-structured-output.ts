import { z } from 'zod';
import { AiGenerationError } from '../../ai-jobs/ai-generation.error';

export function parseStructuredOutput<T extends z.ZodType>(
  text: string,
  schema: T,
): z.output<T> {
  let payload: unknown;

  try {
    payload = JSON.parse(text);
  } catch {
    throw new AiGenerationError('INVALID_AI_OUTPUT', false);
  }

  const result = schema.safeParse(payload);

  if (!result.success) {
    throw new AiGenerationError('INVALID_AI_OUTPUT', false);
  }

  return result.data;
}
