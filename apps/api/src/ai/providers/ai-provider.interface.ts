export interface AiGenerationRequest {
  systemInstruction: string;
  prompt: string;
  jsonSchema: Record<string, unknown>;
  maxOutputTokens: number;
}

export interface AiGenerationResult {
  text: string;
  usage: {
    inputTokens: number | null;
    generatedTokens: number | null;
    totalTokens: number | null;
  };
}

export interface AiProvider {
  generateStructured(
    request: AiGenerationRequest,
    signal: AbortSignal,
  ): Promise<AiGenerationResult>;
}
