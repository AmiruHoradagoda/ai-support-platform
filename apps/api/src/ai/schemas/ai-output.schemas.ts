import { z } from 'zod';

import { TicketCategory, TicketPriority } from '../../generated/prisma/enums';

const triageShape = z.strictObject({
  category: z.enum(TicketCategory),
  priority: z.enum(TicketPriority),
  summary: z.string(),
});

const replyDraftShape = z.strictObject({
  draft: z.string(),
});

export const triageOutputSchema = triageShape.extend({
  summary: z.string().trim().min(1).max(500),
});

export const replyDraftOutputSchema = replyDraftShape.extend({
  draft: z.string().trim().min(1).max(4000),
});

export type TriageOutput = z.infer<typeof triageOutputSchema>;

export type ReplyDraftOutput = z.infer<typeof replyDraftOutputSchema>;

function toProviderSchema(schema: z.ZodType): Record<string, unknown> {
  const jsonSchema: Record<string, unknown> = {
    ...z.toJSONSchema(schema),
  };

  delete jsonSchema['$schema'];

  return jsonSchema;
}

export const triageJsonSchema = toProviderSchema(triageShape);

export const replyDraftJsonSchema = toProviderSchema(replyDraftShape);
