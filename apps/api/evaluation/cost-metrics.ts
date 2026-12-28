import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

import { z } from 'zod';

const pricingSchema = z.object({
  model: z.string(),
  currency: z.literal('USD'),

  inputPricePerMillion: z.number().nonnegative(),
  outputPricePerMillion: z.number().nonnegative(),

  pricingMode: z.literal('standard-paid-uncached'),
  pricingCheckedAt: z.string(),
  source: z.string(),
});

const usageSchema = z.object({
  inputTokens: z.number().int().nonnegative().nullable(),
  generatedTokens: z.number().int().nonnegative().nullable(),
  totalTokens: z.number().int().nonnegative().nullable(),
});

const reportSchema = z.object({
  model: z.string(),
  dataset: z.string(),
  fullDataset: z.boolean(),

  results: z
    .array(
      z.object({
        id: z.string(),

        usage: usageSchema.nullable().optional(),
      }),
    )
    .min(1),
});

type Pricing = z.infer<typeof pricingSchema>;

type TokenUsage = z.infer<typeof usageSchema>;

function calculateCost(
  usage: TokenUsage | null | undefined,
  pricing: Pricing,
): number | null {
  if (!usage || usage.inputTokens === null || usage.totalTokens === null) {
    return null;
  }

  const inputTokens = usage.inputTokens;

  const outputTokens = usage.totalTokens - inputTokens;

  if (
    outputTokens < 0 ||
    (usage.generatedTokens !== null && outputTokens < usage.generatedTokens)
  ) {
    return null;
  }

  const inputCost = (inputTokens / 1_000_000) * pricing.inputPricePerMillion;

  const outputCost = (outputTokens / 1_000_000) * pricing.outputPricePerMillion;

  return inputCost + outputCost;
}

async function main() {
  const reportPath = process.argv[2];

  if (!reportPath) {
    throw new Error('Evaluation report path is required');
  }

  const pricingPath = join(__dirname, 'pricing.json');

  const pricing = pricingSchema.parse(
    JSON.parse(await readFile(pricingPath, 'utf8')),
  );

  const report = reportSchema.parse(
    JSON.parse(await readFile(reportPath, 'utf8')),
  );

  if (report.model !== pricing.model) {
    throw new Error('Evaluation model does not match pricing model');
  }

  const costs = report.results.map((result) => ({
    id: result.id,

    estimatedCost: calculateCost(result.usage, pricing),
  }));

  const measuredCosts = costs
    .map((item) => item.estimatedCost)
    .filter((cost): cost is number => cost !== null);

  const totalCost = measuredCosts.reduce((sum, cost) => sum + cost, 0);

  const averageCost =
    measuredCosts.length > 0 ? totalCost / measuredCosts.length : null;

  const summary = {
    totalRequests: costs.length,
    measuredRequests: measuredCosts.length,

    unknownRequests: costs.length - measuredCosts.length,

    coverage: Number(((measuredCosts.length / costs.length) * 100).toFixed(2)),

    estimatedObservedCostUsd:
      measuredCosts.length > 0 ? Number(totalCost.toFixed(8)) : null,

    estimatedAverageCostUsd:
      averageCost !== null ? Number(averageCost.toFixed(8)) : null,

    projectedCostPer1000RequestsUsd:
      averageCost !== null ? Number((averageCost * 1000).toFixed(4)) : null,
  };

  console.table(summary);

  const outputPath = join(
    dirname(reportPath),
    `${basename(reportPath, '.json')}-cost.json`,
  );

  await writeFile(
    outputPath,
    JSON.stringify(
      {
        model: report.model,
        dataset: report.dataset,
        fullDataset: report.fullDataset,
        sourceReport: basename(reportPath),
        pricing,
        summary,
        costs,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`Cost report saved: ${outputPath}`);
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Cost estimation failed',
  );

  process.exitCode = 1;
});
