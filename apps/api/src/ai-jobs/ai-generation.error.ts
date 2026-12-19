export type AiErrorCode =
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_RATE_LIMIT'
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_AUTH_ERROR'
  | 'PROVIDER_QUOTA_EXCEEDED'
  | 'INVALID_AI_OUTPUT'
  | 'AI_PROCESSING_FAILED'
  | 'PROVIDER_REQUEST_ERROR';
export class AiGenerationError extends Error {
  constructor(
    readonly code: AiErrorCode,
    readonly retryable: boolean,
  ) {
    super(code);
    this.name = 'AiGenerationError';
  }
}
