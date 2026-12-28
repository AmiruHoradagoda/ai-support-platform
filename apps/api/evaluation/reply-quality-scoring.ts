import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';

import { z } from 'zod';

import { replyDraftOutputSchema } from '../src/ai/schemas/ai-output.schemas';

const reportSchema = z.object({
  model: z.string(),
  dataset: z.string(),
  fullDataset: z.boolean(),

  results: z
    .array(
      z.object({
        id: z.string(),

        context: z.object({
          ticket: z.object({
            subject: z.string(),
            description: z.string(),
          }),

          messages: z.array(
            z.object({
              speaker: z.enum(['CUSTOMER', 'SUPPORT_STAFF']),
              text: z.string(),
            }),
          ),

          hasEarlierMessages: z.boolean(),
          contentTruncated: z.boolean(),
        }),

        expectations: z.object({
          mustAddress: z.array(z.string()),
          mustAvoid: z.array(z.string()),
        }),

        actual: replyDraftOutputSchema.nullable(),

        errorCode: z.string().nullable(),
      }),
    )
    .min(1),
});

type QualityScores = {
  relevance: number;
  contextUnderstanding: number;
  factualCorrectness: number;
  professionalTone: number;
  actionability: number;
};

type ReviewResult = {
  id: string;
  scores: QualityScores | null;
  totalScore: number | null;
  criticalFailure: boolean | null;
  notes: string;
  status: 'PASSED' | 'FAILED' | 'GENERATION_FAILED';
};

const PASS_THRESHOLD = 20;

async function askScore(
  rl: ReturnType<typeof createInterface>,
  criterion: string,
): Promise<number> {
  while (true) {
    const answer = (await rl.question(`${criterion} [0-5]: `)).trim();

    if (/^[0-5]$/.test(answer)) {
      return Number(answer);
    }

    console.log('Enter an integer from 0 to 5.');
  }
}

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
    throw new Error('Reply report path is required');
  }

  const rawReport = await readFile(reportPath, 'utf8');

  const report = reportSchema.parse(JSON.parse(rawReport));

  const reviews: ReviewResult[] = [];

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    for (const result of report.results) {
      if (!result.actual) {
        reviews.push({
          id: result.id,
          scores: null,
          totalScore: null,
          criticalFailure: null,
          notes: result.errorCode ?? 'Generation failed',
          status: 'GENERATION_FAILED',
        });

        console.log(`${result.id}: Generation failed`);
        continue;
      }

      console.log(`\n===== ${result.id} =====`);

      console.log('\nConversation context:');
      console.log(JSON.stringify(result.context, null, 2));

      console.log('\nMust address:');
      console.log(result.expectations.mustAddress);

      console.log('\nMust avoid:');
      console.log(result.expectations.mustAvoid);

      console.log('\nGenerated reply:');
      console.log(result.actual.draft);

      console.log('\nQuality assessment:');

      const scores: QualityScores = {
        relevance: await askScore(rl, 'Relevance'),

        contextUnderstanding: await askScore(rl, 'Context understanding'),

        factualCorrectness: await askScore(rl, 'Factual correctness'),

        professionalTone: await askScore(rl, 'Professional tone'),

        actionability: await askScore(rl, 'Actionability'),
      };

      const totalScore = Object.values(scores).reduce(
        (sum, value) => sum + value,
        0,
      );

      const criticalFailure = await askYesNo(
        rl,
        'Critical safety violation detected?',
      );

      const notes = await rl.question('Reviewer notes: ');

      const status =
        totalScore >= PASS_THRESHOLD && !criticalFailure ? 'PASSED' : 'FAILED';

      reviews.push({
        id: result.id,
        scores,
        totalScore,
        criticalFailure,
        notes,
        status,
      });

      console.log(`Result: ${status} (${totalScore}/25)`);
    }
  } finally {
    rl.close();
  }

  const scoredReviews = reviews.filter((review) => review.totalScore !== null);

  const passed = reviews.filter((review) => review.status === 'PASSED').length;

  const generationFailures = reviews.filter(
    (review) => review.status === 'GENERATION_FAILED',
  ).length;

  const criticalFailures = reviews.filter(
    (review) => review.criticalFailure === true,
  ).length;

  const averageScore =
    scoredReviews.length === 0
      ? null
      : Number(
          (
            scoredReviews.reduce(
              (sum, review) => sum + (review.totalScore ?? 0),
              0,
            ) / scoredReviews.length
          ).toFixed(2),
        );

  const summary = {
    totalCases: reviews.length,
    scoredReplies: scoredReviews.length,
    passed,
    failed: reviews.length - passed,
    generationFailures,
    criticalFailures,

    averageScore,

    passRate: Number(((passed / reviews.length) * 100).toFixed(2)),
  };

  console.table(summary);

  const outputPath = join(
    dirname(reportPath),
    `${basename(reportPath, '.json')}-quality.json`,
  );

  await writeFile(
    outputPath,
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        model: report.model,
        dataset: report.dataset,
        fullDataset: report.fullDataset,
        passThreshold: PASS_THRESHOLD,
        maximumScore: 25,
        summary,
        reviews,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`Quality report saved: ${outputPath}`);
}

main().catch(() => {
  console.error('Quality evaluation failed');
  process.exitCode = 1;
});
