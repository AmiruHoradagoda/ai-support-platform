import 'dotenv/config';

import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';

import { z } from 'zod';

import { loadAiConfig } from '../src/ai/ai.config';
import { createGeminiClient } from '../src/ai/providers/gemini.client';
import { GeminiProvider } from '../src/ai/providers/gemini.provider';

import type { AiProvider } from '../src/ai/providers/ai-provider.interface';

import { generateReplyDraft } from '../src/ai/reply-draft/generate-reply-draft';

import type { ReplyDraftOutput } from '../src/ai/schemas/ai-output.schemas';

import { AiGenerationError } from '../src/ai-jobs/ai-generation.error';

import { AI_REQUEST_TIMEOUT_MS } from '../src/ai-jobs/queue/ai-queue.constants';

import { redactSensitiveText } from '../src/ai/security/ai-text-sanitizer';

import {
  UsageTrackingProvider,
  type TokenUsage,
} from './usage-tracking-provider';

import { replyDatasetSchema as datasetSchema } from './dataset-schemas';
import { loadEvaluationDataset } from './evaluation-dataset';

type ReplyEvaluationCase = z.infer<typeof datasetSchema>[number];

type EvaluationResult = {
  id: string;
  context: ReplyEvaluationCase['context'];
  expectations: ReplyEvaluationCase['expectations'];
  actual: ReplyDraftOutput | null;
  latencyMs: number;
  errorCode: string | null;
  usage: TokenUsage | null;
};

async function evaluateCase(
  testCase: ReplyEvaluationCase,
  provider: AiProvider,
): Promise<EvaluationResult> {
  const startedAt = performance.now();
  const trackingProvider = new UsageTrackingProvider(provider);

  const signal = AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS);

  try {
    const actual = await generateReplyDraft(
      testCase.context,
      trackingProvider,
      signal,
    );

    signal.throwIfAborted();

    return {
      id: testCase.id,
      context: testCase.context,
      expectations: testCase.expectations,
      actual,

      latencyMs: Math.round(performance.now() - startedAt),

      errorCode: null,
      usage: trackingProvider.usage,
    };
  } catch (error) {
    return {
      id: testCase.id,
      context: testCase.context,
      expectations: testCase.expectations,

      actual: null,

      latencyMs: Math.round(performance.now() - startedAt),

      errorCode: signal.aborted
        ? 'PROVIDER_TIMEOUT'
        : error instanceof AiGenerationError
          ? error.code
          : 'AI_PROCESSING_FAILED',
      usage: trackingProvider.usage,
    };
  }
}
async function main() {
  const { datasetFilename, datasetSha256, dataset, limit } =
    await loadEvaluationDataset('reply-draft.v1.json', datasetSchema);

  // Evaluation fixtures must contain synthetic,
  // already-prepared conversation context only.
  for (const item of dataset) {
    const texts = [
      item.context.ticket.subject,
      item.context.ticket.description,
      ...item.context.messages.map((message) => message.text),
    ];

    if (texts.some((text) => redactSensitiveText(text) !== text)) {
      throw new Error(`Sensitive content detected in ${item.id}`);
    }
  }

  const config = loadAiConfig();

  const provider = new GeminiProvider(createGeminiClient(config), config.model);

  const results: EvaluationResult[] = [];

  console.log(`Model: ${config.model}`);
  console.log(`Evaluating ${limit} replies`);

  for (const testCase of dataset.slice(0, limit)) {
    const result = await evaluateCase(testCase, provider);

    results.push(result);

    console.log(
      `${result.id}: ${
        result.errorCode ?? 'GENERATED'
      } (${result.latencyMs}ms)`,
    );
  }

  const report = {
    createdAt: new Date().toISOString(),
    provider: config.provider,
    model: config.model,
    dataset: datasetFilename,
    datasetSha256,
    datasetSize: dataset.length,
    evaluatedCases: results.length,
    fullDataset: limit === dataset.length,
    results,
  };

  const reportDirectory = join(__dirname, 'reports');

  await mkdir(reportDirectory, {
    recursive: true,
  });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  const reportPath = join(reportDirectory, `reply-${timestamp}.json`);

  await writeFile(reportPath, JSON.stringify(report, null, 2), 'utf8');

  console.log(`Report saved: ${reportPath}`);
}

main().catch((error: unknown) => {
  if (error instanceof z.ZodError) {
    console.error('Invalid evaluation dataset');
  } else {
    console.error('Reply evaluation failed');
  }

  process.exitCode = 1;
});
