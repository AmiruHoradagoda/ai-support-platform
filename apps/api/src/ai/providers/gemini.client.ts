import { GoogleGenAI } from '@google/genai';
import type { AiConfig } from '../ai.config';

export function createGeminiClient(config: AiConfig): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: config.apiKey,
    vertexai: false,

    httpOptions: {
      timeout: 30_000,
      retryOptions: {
        attempts: 1,
      },
    },
  });
}
