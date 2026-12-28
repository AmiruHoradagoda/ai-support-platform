import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

import { z } from 'zod';

import {
  triageOutputSchema,
  replyDraftOutputSchema,
} from '../src/ai/schemas/ai-output.schemas';

const usageSchema = z.object({
  inputTokens: z.number().int().nonnegative().nullable(),
  generatedTokens: z.number().int().nonnegative().nullable(),
  totalTokens: z.number().int().nonnegative().nullable(),
});

const evaluationReportSchema = z.object({
  model: z.string(),
  dataset: z.string(),
  fullDataset: z.boolean(),

  results: z
    .array(
      z.object({
        id: z.string(),

        actual: z
          .union([triageOutputSchema, replyDraftOutputSchema])
          .nullable(),

        latencyMs: z.number().nonnegative(),

        errorCode: z.string().nullable(),

        usage: usageSchema.nullable().optional(),
      }),
    )
    .min(1),
});
function percentile(values: number[], probability: number): number | null {
  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((a, b) => a - b);

  const index = Math.ceil(probability * sorted.length) - 1;

  return sorted[Math.max(0, index)];
}
function calculateLatencyMetrics(values: number[]) {
  if (values.length === 0) {
    return {
      count: 0,
      min: null,
      max: null,
      average: null,
      p50: null,
      p95: null,
    };
  }

  const average = values.reduce((sum, value) => sum + value, 0) / values.length;

  return {
    count: values.length,

    min: Math.min(...values),

    max: Math.max(...values),

    average: Number(average.toFixed(2)),

    p50: percentile(values, 0.5),

    p95: percentile(values, 0.95),
  };
}
function calculateTokenMetrics(values: (number | null | undefined)[]) {
  const knownValues = values.filter(
    (value): value is number => typeof value === 'number',
  );

  const sum = knownValues.reduce((total, value) => total + value, 0);

  return {
    measuredRequests: knownValues.length,

    unknownRequests: values.length - knownValues.length,

    observedTotal: knownValues.length > 0 ? sum : null,

    average:
      knownValues.length > 0
        ? Number((sum / knownValues.length).toFixed(2))
        : null,

    coverage:
      values.length > 0
        ? Number(((knownValues.length / values.length) * 100).toFixed(2))
        : null,
  };
}
async function main() {
  const reportPath = process.argv[2];

  if (!reportPath) {
    throw new Error('Evaluation report path is required');
  }

  const rawReport = await readFile(reportPath, 'utf8');

  const report = evaluationReportSchema.parse(JSON.parse(rawReport));

  const results = report.results;

  const successful = results.filter((result) => result.actual !== null);

  const failed = results.filter((result) => result.actual === null);

  const failuresByCode: Record<string, number> = {};

  for (const result of failed) {
    const code = result.errorCode ?? 'UNKNOWN_ERROR';

    failuresByCode[code] = (failuresByCode[code] ?? 0) + 1;
  }

  const summary = {
    totalRequests: results.length,

    successfulRequests: successful.length,

    failedRequests: failed.length,

    failureRate: Number(((failed.length / results.length) * 100).toFixed(2)),

    latency: {
      allAttempts: calculateLatencyMetrics(
        results.map((result) => result.latencyMs),
      ),

      successfulGenerations: calculateLatencyMetrics(
        successful.map((result) => result.latencyMs),
      ),
    },

    tokens: {
      input: calculateTokenMetrics(
        results.map((result) => result.usage?.inputTokens),
      ),

      generated: calculateTokenMetrics(
        results.map((result) => result.usage?.generatedTokens),
      ),

      total: calculateTokenMetrics(
        results.map((result) => result.usage?.totalTokens),
      ),
    },

    failuresByCode,
  };

  console.log('\nLatency — all attempts');
  console.table(summary.latency.allAttempts);

  console.log('\nLatency — successful generations');
  console.table(summary.latency.successfulGenerations);

  console.log('\nToken usage');
  console.table(summary.tokens);

  console.log('\nFailures');
  console.table(failuresByCode);

  console.log(`Failure rate: ${summary.failureRate}%`);

  const outputPath = join(
    dirname(reportPath),
    `${basename(reportPath, '.json')}-performance.json`,
  );

  await writeFile(
    outputPath,
    JSON.stringify(
      {
        model: report.model,
        dataset: report.dataset,
        fullDataset: report.fullDataset,
        sourceReport: basename(reportPath),
        summary,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`Performance report saved: ${outputPath}`);
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Performance evaluation failed',
  );

  process.exitCode = 1;
});
