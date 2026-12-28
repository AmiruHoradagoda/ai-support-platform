import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import type { z } from 'zod';

export async function loadEvaluationDataset<T extends { id: string }>(
  defaultFilename: string,
  schema: z.ZodType<T[]>,
  args = process.argv.slice(2),
) {
  const { values, positionals } = parseArgs({
    args,
    options: { dataset: { type: 'string' } },
    allowPositionals: true,
    strict: true,
  });

  if (positionals.length > 1) {
    throw new Error('Expected at most one positional case limit');
  }

  const datasetFilename = values.dataset ?? defaultFilename;

  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.json$/.test(datasetFilename)) {
    throw new Error('Dataset must be a JSON filename in evaluation/datasets');
  }

  const rawDataset = await readFile(
    join(__dirname, 'datasets', datasetFilename),
    'utf8',
  );
  const dataset = schema.parse(JSON.parse(rawDataset.replace(/^\uFEFF/, '')));

  if (new Set(dataset.map((item) => item.id)).size !== dataset.length) {
    throw new Error('Duplicate evaluation case IDs');
  }

  const limit = Number(positionals[0] ?? dataset.length);

  if (!Number.isInteger(limit) || limit < 1 || limit > dataset.length) {
    throw new Error('Invalid evaluation case limit');
  }

  return {
    datasetFilename,
    datasetSha256: createHash('sha256').update(rawDataset).digest('hex'),
    dataset,
    limit,
  };
}
