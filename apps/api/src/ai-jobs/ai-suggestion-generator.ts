import type { AiJobType } from '../generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';

export interface AiSuggestionGenerator {
  generate(
    input: {
      ticketId: string;
      type: AiJobType;
    },
    signal: AbortSignal,
  ): Promise<Prisma.InputJsonObject>;
}
