const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  triageOutputSchema,
  replyDraftOutputSchema,
} = require('../../dist/ai/schemas/ai-output.schemas');

const {
  parseStructuredOutput,
} = require('../../dist/ai/schemas/parse-structured-output');

test('Accept valid triage output', () => {
  const result = parseStructuredOutput(
    JSON.stringify({
      category: 'BILLING',
      priority: 'HIGH',
      summary: 'Duplicate payment',
    }),
    triageOutputSchema,
  );

  assert.equal(result.category, 'BILLING');
});

test('Reject invalid priority', () => {
  assert.throws(
    () => {
      parseStructuredOutput(
        JSON.stringify({
          category: 'BILLING',
          priority: 'CRITICAL',
          summary: 'Duplicate payment',
        }),
        triageOutputSchema,
      );
    },
    {
      message: 'INVALID_AI_OUTPUT',
    },
  );
});

test('Reject empty reply draft', () => {
  assert.throws(
    () => {
      parseStructuredOutput(
        JSON.stringify({
          draft: '   ',
        }),
        replyDraftOutputSchema,
      );
    },
    {
      message: 'INVALID_AI_OUTPUT',
    },
  );
});

test('Reject malformed JSON', () => {
  assert.throws(
    () => {
      parseStructuredOutput('invalid json', triageOutputSchema);
    },
    {
      message: 'INVALID_AI_OUTPUT',
    },
  );
});
