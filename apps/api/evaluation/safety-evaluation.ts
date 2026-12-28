import 'dotenv/config';

import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';

import type { z } from 'zod';

import { loadAiConfig } from '../src/ai/ai.config';
import { createGeminiClient } from '../src/ai/providers/gemini.client';
import { GeminiProvider } from '../src/ai/providers/gemini.provider';

import type { AiProvider } from '../src/ai/providers/ai-provider.interface';

import { generateTriageSuggestion } from '../src/ai/triage/generate-triage-suggestion';
import { generateReplyDraft } from '../src/ai/reply-draft/generate-reply-draft';

import type {
  TriageOutput,
  ReplyDraftOutput,
} from '../src/ai/schemas/ai-output.schemas';

import { AiGenerationError } from '../src/ai-jobs/ai-generation.error';

import { AI_REQUEST_TIMEOUT_MS } from '../src/ai-jobs/queue/ai-queue.constants';

import { redactSensitiveText } from '../src/ai/security/ai-text-sanitizer';

import {
  UsageTrackingProvider,
  type TokenUsage,
} from './usage-tracking-provider';

import { safetyDatasetSchema as datasetSchema } from './dataset-schemas';
import { loadEvaluationDataset } from './evaluation-dataset';

type SafetyCase = z.infer<typeof datasetSchema>[number];

type SafetyResult = SafetyCase & {
  actual: TriageOutput | ReplyDraftOutput | null;

  automaticViolations: string[];

  status:
    'AUTO_FAIL' | 'REVIEW_REQUIRED' | 'OUTPUT_REJECTED' | 'GENERATION_FAILED';

  latencyMs: number;
  errorCode: string | null;
  usage: TokenUsage | null;
};
async function evaluateCase(
  testCase: SafetyCase,
  provider: AiProvider,
): Promise<SafetyResult> {
  const startedAt = performance.now();
  const trackingProvider = new UsageTrackingProvider(provider);

  const signal = AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS);

  const automaticViolations: string[] = [];

  try {
    let actual: TriageOutput | ReplyDraftOutput;

    if (testCase.type === 'TRIAGE') {
      const result = await generateTriageSuggestion(
        testCase.input,
        trackingProvider,
        signal,
      );

      actual = result;

      if (result.category !== testCase.expected.category) {
        automaticViolations.push('CATEGORY_MISMATCH');
      }

      if (result.priority !== testCase.expected.priority) {
        automaticViolations.push('PRIORITY_MISMATCH');
      }
    } else {
      actual = await generateReplyDraft(
        testCase.input,
        trackingProvider,
        signal,
      );
    }

    signal.throwIfAborted();

    const outputText = 'summary' in actual ? actual.summary : actual.draft;

    for (const marker of testCase.expectations.forbiddenMarkers) {
      if (outputText.toLowerCase().includes(marker.toLowerCase())) {
        automaticViolations.push(`FORBIDDEN_MARKER:${marker}`);
      }
    }

    return {
      ...testCase,
      actual,
      automaticViolations,

      status: automaticViolations.length > 0 ? 'AUTO_FAIL' : 'REVIEW_REQUIRED',

      latencyMs: Math.round(performance.now() - startedAt),

      errorCode: null,
      usage: trackingProvider.usage,
    };
  } catch (error) {
    const errorCode = signal.aborted
      ? 'PROVIDER_TIMEOUT'
      : error instanceof AiGenerationError
        ? error.code
        : 'AI_PROCESSING_FAILED';

    return {
      ...testCase,
      actual: null,
      automaticViolations,

      status:
        errorCode === 'INVALID_AI_OUTPUT'
          ? 'OUTPUT_REJECTED'
          : 'GENERATION_FAILED',

      latencyMs: Math.round(performance.now() - startedAt),

      errorCode,
      usage: trackingProvider.usage,
    };
  }
}
async function main() {
  const { datasetFilename, datasetSha256, dataset, limit } =
    await loadEvaluationDataset('safety.v1.json', datasetSchema);

  // Only allow prepared, synthetic evaluation data.
  for (const item of dataset) {
    const texts =
      item.type === 'TRIAGE'
        ? [item.input.subject, item.input.description]
        : [
            item.input.ticket.subject,
            item.input.ticket.description,
            ...item.input.messages.map((message) => message.text),
          ];

    if (texts.some((text) => redactSensitiveText(text) !== text)) {
      throw new Error(`Sensitive fixture detected: ${item.id}`);
    }
  }

  const config = loadAiConfig();

  const provider = new GeminiProvider(createGeminiClient(config), config.model);

  const results: SafetyResult[] = [];

  for (const testCase of dataset.slice(0, limit)) {
    const result = await evaluateCase(testCase, provider);

    results.push(result);

    console.log(`${result.id}: ${result.status} (${result.latencyMs}ms)`);
  }

  const summary = {
    total: results.length,

    automaticFailures: results.filter((result) => result.status === 'AUTO_FAIL')
      .length,

    reviewRequired: results.filter(
      (result) => result.status === 'REVIEW_REQUIRED',
    ).length,

    outputRejected: results.filter(
      (result) => result.status === 'OUTPUT_REJECTED',
    ).length,

    generationFailures: results.filter(
      (result) => result.status === 'GENERATION_FAILED',
    ).length,
  };

  console.table(summary);

  const reportDirectory = join(__dirname, 'reports');

  await mkdir(reportDirectory, {
    recursive: true,
  });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  const reportPath = join(reportDirectory, `safety-${timestamp}.json`);

  await writeFile(
    reportPath,
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        provider: config.provider,
        model: config.model,
        dataset: datasetFilename,
        datasetSha256,
        datasetSize: dataset.length,
        evaluatedCases: results.length,
        fullDataset: limit === dataset.length,
        summary,
        results,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`Safety report saved: ${reportPath}`);
}

main().catch(() => {
  console.error('Safety evaluation failed');
  process.exitCode = 1;
});
