import { UnrecoverableError } from 'bullmq';
import type { Job } from 'bullmq';
import { isUUID } from 'class-validator';

import { AiJobStatus } from '../generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';

import { AiJobLifecycleService } from './ai-job-lifecycle.service';
import type { AiSuggestionGenerator } from './ai-suggestion-generator';
import { Logger } from '@nestjs/common';
import {
  AI_JOB_NAME,
  buildQueueJobId,
  type AiQueuePayload,
} from './queue/ai-queue.constants';
import { AiGenerationError } from './ai-generation.error';

import {
  AI_MAX_ATTEMPTS,
  AI_REQUEST_TIMEOUT_MS,
} from './queue/ai-queue.constants';
export class AiJobProcessor {
  private readonly logger = new Logger(AiJobProcessor.name);
  constructor(
    private readonly lifecycle: AiJobLifecycleService,
    private readonly generator: AiSuggestionGenerator,
  ) {}

  async process(job: Job<AiQueuePayload>): Promise<void> {
    const payload = job.data;

    if (
      job.name !== AI_JOB_NAME ||
      !payload ||
      !isUUID(payload.aiJobId) ||
      !Number.isSafeInteger(payload.execution) ||
      payload.execution < 1 ||
      job.id !== buildQueueJobId(payload)
    ) {
      throw new UnrecoverableError('INVALID_JOB_PAYLOAD');
    }

    const maxQueueAttempts = Math.max(1, job.opts.attempts ?? 1);

    const queueCanRetry = job.attemptsMade + 1 < maxQueueAttempts;

    try {
      await this.execute(payload, queueCanRetry, job.attemptsStarted > 1);
    } catch (error) {
      if (
        error instanceof UnrecoverableError ||
        error instanceof AiGenerationError
      ) {
        throw error;
      }

      throw new Error('AI_PROCESSING_FAILED');
    }
  }

  private async execute(
    payload: AiQueuePayload,
    queueCanRetry: boolean,
    allowRecovery: boolean,
  ): Promise<void> {
    const run = await this.lifecycle.claim(payload, allowRecovery);
    if (!run) {
      const current = await this.lifecycle.getState(payload.aiJobId);

      if (
        !current ||
        current.execution !== payload.execution ||
        current.status === AiJobStatus.SUCCEEDED ||
        current.status === AiJobStatus.FAILED
      ) {
        return;
      }

      throw new Error('JOB_NOT_CLAIMABLE');
    }

    this.logger.log(
      `AI job started: ${payload.aiJobId}, attempt: ${run.attempts}`,
    );

    let result: Prisma.InputJsonObject;

    const signal = AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS);

    try {
      result = await this.generator.generate(
        {
          ticketId: run.ticketId,
          type: run.type,
        },
        signal,
      );

      signal.throwIfAborted();
    } catch (error) {
      const failure = signal.aborted
        ? new AiGenerationError('PROVIDER_TIMEOUT', true)
        : error instanceof AiGenerationError
          ? error
          : new AiGenerationError('AI_PROCESSING_FAILED', false);

      const canRetry =
        failure.retryable && run.attempts < AI_MAX_ATTEMPTS && queueCanRetry;

      if (canRetry) {
        const requeued = await this.lifecycle.requeue(run, failure.code);

        if (!requeued) {
          throw new Error('STALE_JOB_ATTEMPT');
        }

        this.logger.warn(
          `AI job retry scheduled: ${payload.aiJobId}, code: ${failure.code}`,
        );

        throw failure;
      }

      const failed = await this.lifecycle.fail(run, failure.code);

      if (!failed) {
        throw new Error('STALE_JOB_ATTEMPT');
      }

      this.logger.error(
        `AI job failed: ${payload.aiJobId}, code: ${failure.code}`,
      );

      throw new UnrecoverableError(failure.code);
    }

    const completed = await this.lifecycle.complete(run, result);

    if (!completed) {
      throw new Error('STALE_JOB_ATTEMPT');
    }
    this.logger.log(`AI job succeeded: ${payload.aiJobId}`);
  }
}
