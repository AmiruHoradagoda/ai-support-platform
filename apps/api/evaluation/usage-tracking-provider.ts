import type {
  AiProvider,
  AiGenerationRequest,
  AiGenerationResult,
} from '../src/ai/providers/ai-provider.interface';

export type TokenUsage = AiGenerationResult['usage'];

export class UsageTrackingProvider implements AiProvider {
  private capturedUsage: TokenUsage | null = null;

  constructor(private readonly delegate: AiProvider) {}

  get usage(): TokenUsage | null {
    return this.capturedUsage;
  }

  async generateStructured(
    request: AiGenerationRequest,
    signal: AbortSignal,
  ): Promise<AiGenerationResult> {
    const result = await this.delegate.generateStructured(request, signal);

    this.capturedUsage = result.usage;

    return result;
  }
}
