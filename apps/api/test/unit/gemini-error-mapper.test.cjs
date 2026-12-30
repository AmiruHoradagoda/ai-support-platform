const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ApiError } = require('@google/genai');

const {
  mapGeminiError,
} = require('../../dist/ai/providers/gemini-error.mapper');

const scenarios = [
  [429, 'PROVIDER_RATE_LIMIT', true],
  [503, 'PROVIDER_UNAVAILABLE', true],
  [504, 'PROVIDER_TIMEOUT', true],
  [403, 'PROVIDER_AUTH_ERROR', false],
  [400, 'PROVIDER_REQUEST_ERROR', false],
];

for (const [status, code, retryable] of scenarios) {
  test(`Map Gemini HTTP ${status}`, () => {
    const error = new ApiError({
      status,
      message: 'Simulated provider error',
    });

    const result = mapGeminiError(error, new AbortController().signal);

    assert.equal(result.code, code);
    assert.equal(result.retryable, retryable);
  });
}
