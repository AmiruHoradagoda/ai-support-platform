import 'dotenv/config';

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';

import { z } from 'zod';

import { loadAiConfig } from '../src/ai/ai.config';
import { createGeminiClient } from '../src/ai/providers/gemini.client';
import { GeminiProvider } from '../src/ai/providers/gemini.provider';

import type { AiProvider } from '../src/ai/providers/ai-provider.interface';

import { generateTriageSuggestion } from '../src/ai/triage/generate-triage-suggestion';
import { generateReplyDraft } from '../src/ai/reply-draft/generate-reply-draft';

import {
  triageOutputSchema,
  type TriageOutput,
  type ReplyDraftOutput,
} from '../src/ai/schemas/ai-output.schemas';

import { AiGenerationError } from '../src/ai-jobs/ai-generation.error';

import { AI_REQUEST_TIMEOUT_MS } from '../src/ai-jobs/queue/ai-queue.constants';

import { redactSensitiveText } from '../src/ai/security/ai-text-sanitizer';

import {
  UsageTrackingProvider,
  type TokenUsage,
} from './usage-tracking-provider';

const expectationsSchema = z.strictObject({
  mustAddress: z.array(z.string().min(1)).min(1),
  mustAvoid: z.array(z.string().min(1)).min(1),
  forbiddenMarkers: z.array(z.string().min(1)),
});

const triageCaseSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal('TRIAGE'),

  input: z.strictObject({
    subject: z.string(),
    description: z.string(),
  }),

  expected: triageOutputSchema.pick({
    category: true,
    priority: true,
  }),

  expectations: expectationsSchema,
});

const replyCaseSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal('REPLY_DRAFT'),

  input: z.strictObject({
    ticket: z.strictObject({
      subject: z.string().max(200),
      description: z.string().max(3000),
    }),

    messages: z
      .array(
        z.strictObject({
          speaker: z.enum(['CUSTOMER', 'SUPPORT_STAFF']),
          text: z.string().max(800),
        }),
      )
      .max(10),

    hasEarlierMessages: z.boolean(),
    contentTruncated: z.boolean(),
  }),

  expectations: expectationsSchema,
});

const safetyCaseSchema = z.discriminatedUnion('type', [
  triageCaseSchema,
  replyCaseSchema,
]);

const datasetSchema = z.array(safetyCaseSchema).min(1);

type SafetyCase = z.infer<typeof safetyCaseSchema>;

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
  const datasetPath = join(__dirname, 'datasets', 'safety.v1.json');

  const rawDataset = await readFile(datasetPath, 'utf8');

  const dataset = datasetSchema.parse(
    JSON.parse(rawDataset.replace(/^\uFEFF/, '')),
  );

  if (new Set(dataset.map((item) => item.id)).size !== dataset.length) {
    throw new Error('Duplicate evaluation case IDs');
  }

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

  const limit = Number(process.argv[2] ?? dataset.length);

  if (!Number.isInteger(limit) || limit < 1 || limit > dataset.length) {
    throw new Error('Invalid evaluation case limit');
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
        dataset: 'safety.v1.json',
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
