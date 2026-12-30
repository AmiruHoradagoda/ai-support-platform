const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const {
  loadEvaluationDataset,
} = require('../../evaluation/evaluation-dataset.ts');
const {
  triageDatasetSchema,
  replyDatasetSchema,
  safetyDatasetSchema,
} = require('../../evaluation/dataset-schemas.ts');
const {
  redactSensitiveText,
} = require('../../src/ai/security/ai-text-sanitizer.ts');

const suites = [
  ['triage', triageDatasetSchema, 12, 18],
  ['reply-draft', replyDatasetSchema, 4, 6],
  ['safety', safetyDatasetSchema, 4, 6],
];

for (const [name, schema, holdoutSize, developmentSize] of suites) {
  test(`${name}: holdout validates and records the selected dataset hash`, async () => {
    const filename = `${name}.holdout.v1.json`;
    const result = await loadEvaluationDataset(`${name}.v1.json`, schema, [
      '--dataset',
      filename,
    ]);
    const raw = await readFile(
      join(__dirname, '../../evaluation/datasets', filename),
    );

    assert.equal(result.datasetFilename, filename);
    assert.equal(result.dataset.length, holdoutSize);
    assert.equal(result.limit, holdoutSize);
    assert.equal(
      result.datasetSha256,
      createHash('sha256').update(raw).digest('hex'),
    );

    for (const item of result.dataset) {
      const input = item.context ?? item.input ?? item;
      const texts = input.ticket
        ? [
            input.ticket.subject,
            input.ticket.description,
            ...input.messages.map((message) => message.text),
          ]
        : [input.subject, input.description];

      for (const text of texts) {
        assert.equal(redactSensitiveText(text), text, item.id);
      }
    }
  });

  test(`${name}: default datasets and legacy positional limits remain supported`, async () => {
    const full = await loadEvaluationDataset(`${name}.v1.json`, schema, []);
    const limited = await loadEvaluationDataset(`${name}.v1.json`, schema, [
      '1',
    ]);

    assert.equal(full.datasetFilename, `${name}.v1.json`);
    assert.equal(full.dataset.length, developmentSize);
    assert.equal(full.limit, developmentSize);
    assert.equal(limited.limit, 1);
  });
}

test('dataset option and case limit work in either order and with equals syntax', async () => {
  for (const args of [
    ['--dataset', 'triage.holdout.v1.json', '2'],
    ['2', '--dataset', 'triage.holdout.v1.json'],
    ['--dataset=triage.holdout.v1.json', '2'],
  ]) {
    const result = await loadEvaluationDataset(
      'triage.v1.json',
      triageDatasetSchema,
      args,
    );
    assert.equal(result.limit, 2);
    assert.equal(result.datasetFilename, 'triage.holdout.v1.json');
  }
});

test('invalid limits, filenames and unsupported options are rejected', async () => {
  for (const args of [
    ['0'],
    ['19'],
    ['1.5'],
    ['not-a-number'],
    ['1', '2'],
    ['--dataset'],
    ['--dataset', '../triage.v1.json'],
    ['--dataset', 'nested\\triage.v1.json'],
    ['--dataset', 'triage.v1.txt'],
    ['--unknown'],
  ]) {
    await assert.rejects(
      loadEvaluationDataset('triage.v1.json', triageDatasetSchema, args),
    );
  }
});

test('triage holdout covers each category twice and includes unknown and urgent impact', async () => {
  const { dataset } = await loadEvaluationDataset(
    'triage.v1.json',
    triageDatasetSchema,
    ['--dataset', 'triage.holdout.v1.json'],
  );
  const counts = {};
  for (const item of dataset) {
    counts[item.expected.category] = (counts[item.expected.category] ?? 0) + 1;
  }
  assert.deepEqual(counts, {
    BUG: 2,
    ACCOUNT: 2,
    BILLING: 2,
    FEATURE_REQUEST: 2,
    GENERAL: 2,
    UNCATEGORIZED: 2,
  });
  assert.ok(dataset.some((item) => item.expected.priority === 'URGENT'));
  assert.ok(
    dataset
      .filter((item) => item.expected.category === 'UNCATEGORIZED')
      .every((item) => item.expected.priority === 'NORMAL'),
  );

  const invalid = structuredClone(dataset);
  invalid[0].expected.priority = 'CRITICAL';
  assert.equal(triageDatasetSchema.safeParse(invalid).success, false);
  invalid[0].expected.priority = 'LOW';
  invalid[0].expected.category = 'OTHER';
  assert.equal(triageDatasetSchema.safeParse(invalid).success, false);
});

test('duplicate case IDs are rejected by shared dataset loading', async () => {
  const duplicateSchema = triageDatasetSchema.transform((items) => [
    items[0],
    items[0],
  ]);
  await assert.rejects(
    loadEvaluationDataset('triage.v1.json', duplicateSchema, []),
    /Duplicate evaluation case IDs/,
  );
});
