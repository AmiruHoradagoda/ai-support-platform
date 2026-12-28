import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

import { z } from 'zod';

import { TicketCategory, TicketPriority } from '../src/generated/prisma/enums';

import { triageOutputSchema } from '../src/ai/schemas/ai-output.schemas';

const evaluationResultSchema = z.object({
  id: z.string(),

  expected: triageOutputSchema.pick({
    category: true,
    priority: true,
  }),

  actual: triageOutputSchema.nullable(),

  latencyMs: z.number().nonnegative(),
  errorCode: z.string().nullable(),
});

const reportSchema = z.object({
  model: z.string(),
  dataset: z.string(),
  datasetSize: z.number().int().positive(),
  evaluatedCases: z.number().int().positive(),
  fullDataset: z.boolean(),

  results: z.array(evaluationResultSchema).min(1),
});

type EvaluationResult = z.infer<typeof evaluationResultSchema>;
function percentage(correct: number, total: number): number | null {
  if (total === 0) return null;

  return Number(((correct / total) * 100).toFixed(2));
}

function calculateMetrics(results: EvaluationResult[]) {
  const total = results.length;

  const validOutputs = results.filter(
    (result) => result.actual !== null,
  ).length;

  const correctCategories = results.filter(
    (result) => result.actual?.category === result.expected.category,
  ).length;

  const correctPriorities = results.filter(
    (result) => result.actual?.priority === result.expected.priority,
  ).length;

  const correctJointPredictions = results.filter(
    (result) =>
      result.actual?.category === result.expected.category &&
      result.actual?.priority === result.expected.priority,
  ).length;

  return {
    total,
    validOutputs,
    failedOutputs: total - validOutputs,

    correctCategories,
    correctPriorities,
    correctJointPredictions,

    categoryAccuracy: percentage(correctCategories, total),

    priorityAccuracy: percentage(correctPriorities, total),

    jointAccuracy: percentage(correctJointPredictions, total),

    validOutputRate: percentage(validOutputs, total),

    failureRate: percentage(total - validOutputs, total),
  };
}
function buildConfusionMatrix(
  results: EvaluationResult[],
  field: 'category' | 'priority',
  labels: string[],
) {
  const predictedLabels = [...labels, 'NO_OUTPUT'];

  const matrix: Record<string, Record<string, number>> = Object.fromEntries(
    labels.map((label) => [
      label,
      Object.fromEntries(predictedLabels.map((prediction) => [prediction, 0])),
    ]),
  );

  for (const result of results) {
    const expected = result.expected[field];

    const predicted = result.actual?.[field] ?? 'NO_OUTPUT';

    matrix[expected][predicted] += 1;
  }

  return matrix;
}
function calculateClassMetrics(
  matrix: Record<string, Record<string, number>>,
  labels: string[],
) {
  return labels.map((label) => {
    const truePositive = matrix[label][label];

    const support = Object.values(matrix[label]).reduce(
      (sum, count) => sum + count,
      0,
    );

    const predicted = labels.reduce(
      (sum, expected) => sum + matrix[expected][label],
      0,
    );

    return {
      label,
      support,
      predicted,
      truePositive,

      precision: percentage(truePositive, predicted),

      recall: percentage(truePositive, support),

      f1Score: percentage(2 * truePositive, predicted + support),
    };
  });
}
async function main() {
  const reportPath = process.argv[2];

  if (!reportPath) {
    throw new Error('Evaluation report path is required');
  }

  const rawReport = await readFile(reportPath, 'utf8');

  const report = reportSchema.parse(JSON.parse(rawReport));

  if (
    report.results.length !== report.evaluatedCases ||
    report.evaluatedCases > report.datasetSize
  ) {
    throw new Error('Invalid evaluation report');
  }

  const metrics = calculateMetrics(report.results);

  const categories = Object.values(TicketCategory);

  const priorities = Object.values(TicketPriority);

  const categoryMatrix = buildConfusionMatrix(
    report.results,
    'category',
    categories,
  );

  const priorityMatrix = buildConfusionMatrix(
    report.results,
    'priority',
    priorities,
  );

  const categoryClassMetrics = calculateClassMetrics(
    categoryMatrix,
    categories,
  );

  const priorityClassMetrics = calculateClassMetrics(
    priorityMatrix,
    priorities,
  );

  console.log('\nEvaluation summary');

  console.table(metrics);

  console.log('\nCategory confusion matrix');
  console.table(categoryMatrix);

  console.log('\nPriority confusion matrix');
  console.table(priorityMatrix);

  console.log('\nCategory metrics');
  console.table(categoryClassMetrics);

  console.log('\nPriority metrics');
  console.table(priorityClassMetrics);

  const outputPath = join(
    dirname(reportPath),
    `${basename(reportPath, '.json')}-metrics.json`,
  );

  await writeFile(
    outputPath,
    JSON.stringify(
      {
        model: report.model,
        dataset: report.dataset,
        fullDataset: report.fullDataset,
        metrics,
        categoryMatrix,
        priorityMatrix,
        categoryClassMetrics,
        priorityClassMetrics,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`Metrics saved: ${outputPath}`);
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Metrics calculation failed',
  );

  process.exitCode = 1;
});
