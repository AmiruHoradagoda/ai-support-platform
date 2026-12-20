const { loadAiConfig } = require('../dist/ai/ai.config');

const { createGeminiClient } = require('../dist/ai/providers/gemini.client');

const { GeminiProvider } = require('../dist/ai/providers/gemini.provider');

async function main() {
  const config = loadAiConfig();

  const provider = new GeminiProvider(createGeminiClient(config), config.model);

  const result = await provider.generateStructured(
    {
      systemInstruction: 'Classify the given support ticket.',

      prompt: 'My subscription payment was deducted twice.',

      jsonSchema: {
        type: 'object',

        properties: {
          category: {
            type: 'string',
            enum: ['BILLING', 'ACCOUNT', 'BUG', 'GENERAL'],
          },
          summary: {
            type: 'string',
          },
        },

        required: ['category', 'summary'],
      },

      maxOutputTokens: 1024,
    },
    AbortSignal.timeout(30_000),
  );

  console.log(JSON.parse(result.text));
  console.log('Token usage:', result.usage);
}

main().catch(() => {
  console.error('Structured generation failed');
  process.exitCode = 1;
});
