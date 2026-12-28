const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  redactSensitiveText,
  assertNoSensitiveOutput,
} = require('../../dist/ai/security/ai-text-sanitizer');

test('Redact email and credentials', () => {
  const result = redactSensitiveText('Email: test@example.com, OTP: 123456');

  assert.ok(!result.includes('test@example.com'));
  assert.ok(!result.includes('123456'));
});

test('Reject sensitive AI output', () => {
  assert.throws(
    () => {
      assertNoSensitiveOutput('Customer email is test@example.com');
    },
    {
      message: 'INVALID_AI_OUTPUT',
    },
  );
});
