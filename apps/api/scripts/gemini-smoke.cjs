const { loadAiConfig } = require('../dist/ai/ai.config');

const { createGeminiClient } = require('../dist/ai/providers/gemini.client');

async function main() {
  const config = loadAiConfig();
  const client = createGeminiClient(config);

  const response = await client.models.generateContent({
    model: config.model,

    contents: 'Reply with exactly: AI provider ready',

    config: {
      maxOutputTokens: 256,
      abortSignal: AbortSignal.timeout(30_000),
    },
  });

  if (!response.text?.trim()) {
    throw new Error('Empty AI response');
  }

  console.log('Model:', config.model);
  console.log('Response:', response.text);
}

main().catch((error) => {
  console.error(
    'Gemini smoke test failed.',
    typeof error?.status === 'number'
      ? `HTTP status: ${error.status}`
      : 'Check configuration or connectivity.',
  );

  process.exitCode = 1;
});
