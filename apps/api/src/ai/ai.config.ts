export interface AiConfig {
  provider: 'gemini';
  model: string;
  apiKey: string;
}

export function loadAiConfig(): AiConfig {
  const provider = process.env.AI_PROVIDER;
  const model = process.env.AI_MODEL?.trim();
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (provider !== 'gemini') {
    throw new Error('Unsupported AI provider');
  }

  if (!model) {
    throw new Error('AI_MODEL is required');
  }

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required');
  }

  return {
    provider,
    model,
    apiKey,
  };
}
