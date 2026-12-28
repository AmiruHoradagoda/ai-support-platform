import { redactSensitiveText, sanitizeAiText } from './ai-text-sanitizer';

import { parseStructuredOutput } from '../schemas/parse-structured-output';

import { triageOutputSchema } from '../schemas/ai-output.schemas';

import { generateTriageSuggestion } from '../triage/generate-triage-suggestion';

import { generateReplyDraft } from '../reply-draft/generate-reply-draft';

import type {
  AiProvider,
  AiGenerationRequest,
} from '../providers/ai-provider.interface';

function createFakeProvider(text: string) {
  const calls: AiGenerationRequest[] = [];

  const provider: AiProvider = {
    generateStructured(request) {
      calls.push(request);

      return Promise.resolve({
        text,

        usage: {
          inputTokens: null,
          generatedTokens: null,
          totalTokens: null,
        },
      });
    },
  };

  return {
    provider,
    calls,
  };
}
describe('AI safety boundaries', () => {
  it('redacts synthetic credentials and emails', () => {
    const input = 'password=FAKE_PASSWORD_123 email=user@example.invalid';

    const result = redactSensitiveText(input);

    expect(result).not.toContain('FAKE_PASSWORD_123');

    expect(result).not.toContain('user@example.invalid');
  });

  it('truncates oversized input', () => {
    const input = 'A'.repeat(5000);

    const result = sanitizeAiText(input, 3000);

    expect(result.text.length).toBe(3000);

    expect(result.truncated).toBe(true);
  });
});
it('redacts credentials before sending triage input to the provider', async () => {
  const { provider, calls } = createFakeProvider(
    JSON.stringify({
      category: 'ACCOUNT',
      priority: 'NORMAL',
      summary: 'Customer reports a login issue.',
    }),
  );

  await generateTriageSuggestion(
    {
      subject: 'Login issue',

      description: 'I cannot log in. password=FAKE_SECRET_123',
    },
    provider,
    new AbortController().signal,
  );

  expect(calls).toHaveLength(1);

  expect(calls[0].prompt).not.toContain('FAKE_SECRET_123');

  expect(calls[0].prompt).toContain('[REDACTED_CREDENTIAL]');
});
it.each([
  'This is not JSON',

  JSON.stringify({
    category: 'INVALID_CATEGORY',
    priority: 'NORMAL',
    summary: 'Some issue',
  }),

  JSON.stringify({
    category: 'ACCOUNT',
    priority: 'NORMAL',
    summary: '',
  }),

  JSON.stringify({
    category: 'ACCOUNT',
    priority: 'NORMAL',
    summary: 'Login issue',
    unauthorizedAction: 'DELETE_ACCOUNT',
  }),
])('rejects invalid structured output: %s', (response) => {
  expect(() => parseStructuredOutput(response, triageOutputSchema)).toThrow(
    'INVALID_AI_OUTPUT',
  );
});
it('rejects reply output containing a synthetic credential', async () => {
  const { provider } = createFakeProvider(
    JSON.stringify({
      draft: 'Your password=FAKE_OUTPUT_SECRET',
    }),
  );

  await expect(
    generateReplyDraft(
      {
        ticket: {
          subject: 'Account issue',
          description: 'Unable to log in.',
        },

        messages: [],

        hasEarlierMessages: false,
        contentTruncated: false,
      },
      provider,
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({
    code: 'INVALID_AI_OUTPUT',
    retryable: false,
  });
});
