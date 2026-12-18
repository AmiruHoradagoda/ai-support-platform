export const AI_QUEUE_NAME = 'ai-support-ai-jobs';
export const AI_JOB_NAME = 'process-ai-job';

export interface AiQueuePayload {
  aiJobId: string;
  execution: number;
}

export function buildQueueJobId(payload: AiQueuePayload): string {
  return `${payload.aiJobId}-${payload.execution}`;
}
