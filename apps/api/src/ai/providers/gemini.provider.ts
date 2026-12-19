//our gemini adapter

import type { GoogleGenAI } from '@google/genai';
import { FinishReason } from '@google/genai';

import type {
  AiProvider,
  AiGenerationRequest,
  AiGenerationResult,
} from './ai-provider.interface';

import { AiGenerationError } from '../../ai-jobs/ai-generation.error';
import { mapGeminiError } from './gemini-error.mapper';

export class GeminiProvider implements AiProvider {
  constructor(
    private readonly client: GoogleGenAI,
    private readonly model: string,
  ) {}

  async generateStructured(
    request: AiGenerationRequest,
    signal: AbortSignal,
  ): Promise<AiGenerationResult> {
    try {
      const response = await this.client.models.generateContent({
        model: this.model,
        contents: request.prompt,

        config: {
          systemInstruction: request.systemInstruction,
          responseMimeType: 'application/json',
          responseJsonSchema: request.jsonSchema,
          maxOutputTokens: request.maxOutputTokens,
          abortSignal: signal,
        },
      });

      signal.throwIfAborted();

      if (response.candidates?.[0]?.finishReason !== FinishReason.STOP) {
        throw new AiGenerationError('INVALID_AI_OUTPUT', false);
      }

      const text = response.text;

      if (!text?.trim()) {
        throw new AiGenerationError('INVALID_AI_OUTPUT', false);
      }

      return {
        text,
        usage: {
          inputTokens: response.usageMetadata?.promptTokenCount ?? null,

          generatedTokens: response.usageMetadata?.candidatesTokenCount ?? null,

          totalTokens: response.usageMetadata?.totalTokenCount ?? null,
        },
      };
    } catch (error) {
      throw mapGeminiError(error, signal);
    }
  }
}
