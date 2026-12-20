import { ApiError } from '@google/genai';

import { AiGenerationError } from '../../ai-jobs/ai-generation.error';
// map to our custom AiGenerationError
export function mapGeminiError(
  error: unknown,
  signal: AbortSignal,
): AiGenerationError {
  if (error instanceof AiGenerationError) {
    return error;
  }

  if (
    signal.aborted ||
    (error instanceof Error &&
      ['TimeoutError', 'AbortError'].includes(error.name))
  ) {
    return new AiGenerationError('PROVIDER_TIMEOUT', true);
  }

  if (error instanceof ApiError) {
    switch (error.status) {
      case 408:
      case 504:
        return new AiGenerationError('PROVIDER_TIMEOUT', true);

      case 429:
        return new AiGenerationError('PROVIDER_RATE_LIMIT', true);

      case 500:
      case 502:
      case 503:
        return new AiGenerationError('PROVIDER_UNAVAILABLE', true);

      case 401:
      case 403:
        return new AiGenerationError('PROVIDER_AUTH_ERROR', false);

      case 402:
        return new AiGenerationError('PROVIDER_QUOTA_EXCEEDED', false);

      default:
        return new AiGenerationError('PROVIDER_REQUEST_ERROR', false);
    }
  }
  const networkCode =
    getErrorCode(error) ??
    getErrorCode(error instanceof Error ? error.cause : undefined);

  if (
    networkCode &&
    [
      'ECONNRESET',
      'ECONNREFUSED',
      'EAI_AGAIN',
      'ETIMEDOUT',
      'UND_ERR_CONNECT_TIMEOUT',
      'UND_ERR_SOCKET',
    ].includes(networkCode)
  ) {
    return new AiGenerationError('PROVIDER_UNAVAILABLE', true);
  }
  return new AiGenerationError('AI_PROCESSING_FAILED', false);
}
function getErrorCode(error: unknown): string | undefined {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    return error.code;
  }

  return undefined;
}
