export const AI_QUEUE_NAME = 'ai-support-ai-jobs';
export const AI_JOB_NAME = 'process-ai-job';

export const AI_MAX_ATTEMPTS = 3;
export const AI_BACKOFF_DELAY_MS = 2000;
export const AI_REQUEST_TIMEOUT_MS = 30_000;
export const AI_JOB_STALE_AFTER_MS = 120_000;
export interface AiQueuePayload {
  aiJobId: string;
  execution: number;
}

export function buildQueueJobId(payload: AiQueuePayload): string {
  return `${payload.aiJobId}-${payload.execution}`;
}
