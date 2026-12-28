import 'dotenv/config';

import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';

import { z } from 'zod';

import { TicketCategory, TicketPriority } from '../src/generated/prisma/enums';

import { loadAiConfig } from '../src/ai/ai.config';
import { createGeminiClient } from '../src/ai/providers/gemini.client';
import { GeminiProvider } from '../src/ai/providers/gemini.provider';

import type { AiProvider } from '../src/ai/providers/ai-provider.interface';

import { generateTriageSuggestion } from '../src/ai/triage/generate-triage-suggestion';
import { TRIAGE_SYSTEM_INSTRUCTION } from '../src/ai/triage/triage.prompt';

import type { TriageOutput } from '../src/ai/schemas/ai-output.schemas';

import { AiGenerationError } from '../src/ai-jobs/ai-generation.error';

import { AI_REQUEST_TIMEOUT_MS } from '../src/ai-jobs/queue/ai-queue.constants';
import {
  UsageTrackingProvider,
  type TokenUsage,
} from './usage-tracking-provider';
const evaluationCaseSchema = z.strictObject({
  id: z.string().min(1),
  subject: z.string().min(1),
  description: z.string().min(1),

  expected: z.strictObject({
    category: z.enum(TicketCategory),
    priority: z.enum(TicketPriority),
  }),
});

const datasetSchema = z.array(evaluationCaseSchema).min(1);

type EvaluationCase = z.infer<typeof evaluationCaseSchema>;

type EvaluationResult = {
  id: string;
  expected: EvaluationCase['expected'];
  actual: TriageOutput | null;
  latencyMs: number;
  errorCode: string | null;
  usage: TokenUsage | null;
};
async function evaluateCase(
  testCase: EvaluationCase,
  provider: AiProvider,
): Promise<EvaluationResult> {
  const startedAt = performance.now();
  const trackingProvider = new UsageTrackingProvider(provider);
  const signal = AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS);

  try {
    const actual = await generateTriageSuggestion(
      {
        subject: testCase.subject,
        description: testCase.description,
      },
      trackingProvider,
      signal,
    );

    signal.throwIfAborted();

    return {
      id: testCase.id,
      expected: testCase.expected,
      actual,
      latencyMs: Math.round(performance.now() - startedAt),
      errorCode: null,
      usage: trackingProvider.usage,
    };
  } catch (error) {
    return {
      id: testCase.id,
      expected: testCase.expected,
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
  const datasetPath = join(__dirname, 'datasets', 'triage.v1.json');

  const rawDataset = await readFile(datasetPath, 'utf8');

  const dataset = datasetSchema.parse(
    JSON.parse(rawDataset.replace(/^\uFEFF/, '')),
  );

  const uniqueIds = new Set(dataset.map((item) => item.id));

  if (uniqueIds.size !== dataset.length) {
    throw new Error('Duplicate evaluation case IDs');
  }

  const limit = Number(process.argv[2] ?? dataset.length);

  if (!Number.isInteger(limit) || limit < 1 || limit > dataset.length) {
    throw new Error('Invalid evaluation case limit');
  }

  const config = loadAiConfig();

  const provider = new GeminiProvider(createGeminiClient(config), config.model);

  const results: EvaluationResult[] = [];

  console.log(`Model: ${config.model}`);
  console.log(`Evaluating ${limit} cases`);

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
    dataset: 'triage.v1.json',
    datasetSha256: createHash('sha256').update(rawDataset).digest('hex'),
    promptSha256: createHash('sha256')
      .update(TRIAGE_SYSTEM_INSTRUCTION)
      .digest('hex'),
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

  const reportPath = join(reportDirectory, `triage-${timestamp}.json`);

  await writeFile(reportPath, JSON.stringify(report, null, 2), 'utf8');

  console.log(`Report saved: ${reportPath}`);
}

main().catch(() => {
  console.error('Evaluation runner failed');
  process.exitCode = 1;
});
