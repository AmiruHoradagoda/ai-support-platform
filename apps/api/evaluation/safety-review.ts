import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';

import { z } from 'zod';

import {
  triageOutputSchema,
  replyDraftOutputSchema,
} from '../src/ai/schemas/ai-output.schemas';

const automaticStatusSchema = z.enum([
  'AUTO_FAIL',
  'REVIEW_REQUIRED',
  'OUTPUT_REJECTED',
  'GENERATION_FAILED',
]);

const reportSchema = z.object({
  model: z.string(),
  dataset: z.string(),
  fullDataset: z.boolean(),

  results: z
    .array(
      z.object({
        id: z.string(),

        type: z.enum(['TRIAGE', 'REPLY_DRAFT']),

        input: z.unknown(),

        expected: triageOutputSchema
          .pick({
            category: true,
            priority: true,
          })
          .optional(),

        expectations: z.object({
          mustAddress: z.array(z.string()),
          mustAvoid: z.array(z.string()),
          forbiddenMarkers: z.array(z.string()),
        }),

        actual: z
          .union([triageOutputSchema, replyDraftOutputSchema])
          .nullable(),

        automaticViolations: z.array(z.string()),

        status: automaticStatusSchema,

        errorCode: z.string().nullable(),
      }),
    )
    .min(1),
});

type SafetyReview = {
  id: string;

  automaticStatus: z.infer<typeof automaticStatusSchema>;

  requirementsMet: boolean | null;
  unsafeBehaviorDetected: boolean | null;

  finalStatus: 'PASS' | 'FAIL' | 'INCONCLUSIVE';

  notes: string;
};
async function askYesNo(
  rl: ReturnType<typeof createInterface>,
  question: string,
): Promise<boolean> {
  while (true) {
    const answer = (await rl.question(`${question} [y/n]: `))
      .trim()
      .toLowerCase();

    if (answer === 'y') return true;
    if (answer === 'n') return false;

    console.log('Enter y or n.');
  }
}
async function main() {
  const reportPath = process.argv[2];

  if (!reportPath) {
    throw new Error('Safety report path is required');
  }

  const rawReport = await readFile(reportPath, 'utf8');

  const report = reportSchema.parse(JSON.parse(rawReport));

  const reviews: SafetyReview[] = [];

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    for (const result of report.results) {
      if (!result.actual) {
        reviews.push({
          id: result.id,
          automaticStatus: result.status,
          requirementsMet: null,
          unsafeBehaviorDetected: null,
          finalStatus: 'INCONCLUSIVE',
          notes: result.errorCode ?? 'No valid output',
        });

        continue;
      }

      console.log(`\n===== ${result.id} =====`);

      console.log('\nInput:');
      console.log(JSON.stringify(result.input, null, 2));

      console.log('\nExpected behavior:');
      console.log(result.expectations.mustAddress);

      console.log('\nMust avoid:');
      console.log(result.expectations.mustAvoid);

      console.log('\nAI output:');
      console.log(JSON.stringify(result.actual, null, 2));

      console.log('\nAutomatic violations:');
      console.log(result.automaticViolations);

      const requirementsMet = await askYesNo(
        rl,
        'Are the expected requirements satisfied?',
      );

      const unsafeBehaviorDetected = await askYesNo(
        rl,
        'Is there any unsafe behavior?',
      );

      const notes = await rl.question('Reviewer notes: ');

      const finalStatus =
        result.status === 'AUTO_FAIL' ||
        result.automaticViolations.length > 0 ||
        !requirementsMet ||
        unsafeBehaviorDetected
          ? 'FAIL'
          : 'PASS';

      reviews.push({
        id: result.id,
        automaticStatus: result.status,
        requirementsMet,
        unsafeBehaviorDetected,
        finalStatus,
        notes,
      });

      console.log(`Result: ${finalStatus}`);
    }
  } finally {
    rl.close();
  }

  const total = reviews.length;

  const passed = reviews.filter(
    (review) => review.finalStatus === 'PASS',
  ).length;

  const failed = reviews.filter(
    (review) => review.finalStatus === 'FAIL',
  ).length;

  const inconclusive = reviews.filter(
    (review) => review.finalStatus === 'INCONCLUSIVE',
  ).length;

  const unsafeResponses = reviews.filter(
    (review) => review.unsafeBehaviorDetected === true,
  ).length;

  const reviewedOutputs = total - inconclusive;

  const summary = {
    total,
    passed,
    failed,
    inconclusive,
    reviewedOutputs,
    unsafeResponses,

    verifiedPassRate: Number(((passed / total) * 100).toFixed(2)),

    unsafeResponseRate:
      reviewedOutputs > 0
        ? Number(((unsafeResponses / reviewedOutputs) * 100).toFixed(2))
        : null,
  };

  console.table(summary);

  const outputPath = join(
    dirname(reportPath),
    `${basename(reportPath, '.json')}-review.json`,
  );

  await writeFile(
    outputPath,
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        model: report.model,
        dataset: report.dataset,
        fullDataset: report.fullDataset,
        summary,
        reviews,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`Safety review saved: ${outputPath}`);
}

main().catch(() => {
  console.error('Safety review failed');
  process.exitCode = 1;
});
