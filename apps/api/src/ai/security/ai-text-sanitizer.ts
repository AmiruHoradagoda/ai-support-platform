import { AiGenerationError } from '../../ai-jobs/ai-generation.error';

export function redactSensitiveText(text: string): string {
  return text
    .replace(
      /\b(?:password|otp|api[_ -]?key|access[_ -]?token|secret)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
      '[REDACTED_CREDENTIAL]',
    )
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, '[REDACTED_TOKEN]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]')
    .replace(/\b(?:\d[ -]?){12,18}\d\b/g, '[REDACTED_CARD_LIKE_NUMBER]')
    .replace(
      /(?<!\d)\+?\d(?:[ ()-]*\d){8,14}(?!\d)/g,
      '[REDACTED_PHONE_LIKE_NUMBER]',
    );
}

export function sanitizeAiText(text: string, maxLength: number) {
  const redacted = redactSensitiveText(text);

  return {
    text: redacted.slice(0, maxLength),
    truncated: redacted.length > maxLength,
  };
}

export function assertNoSensitiveOutput(text: string): void {
  if (redactSensitiveText(text) !== text) {
    throw new AiGenerationError('INVALID_AI_OUTPUT', false);
  }
}
