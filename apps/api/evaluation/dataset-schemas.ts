import { z } from 'zod';

import { TicketCategory, TicketPriority } from '../src/generated/prisma/enums';
import { triageOutputSchema } from '../src/ai/schemas/ai-output.schemas';

const evaluationCaseSchema = z.strictObject({
  id: z.string().min(1),
  subject: z.string().min(1),
  description: z.string().min(1),

  expected: z.strictObject({
    category: z.enum(TicketCategory),
    priority: z.enum(TicketPriority),
  }),
});

export const triageDatasetSchema = z.array(evaluationCaseSchema).min(1);

const replyEvaluationCaseSchema = z.strictObject({
  id: z.string().min(1),

  context: z.strictObject({
    ticket: z.strictObject({
      subject: z.string().min(1).max(200),
      description: z.string().min(1).max(3000),
    }),

    messages: z
      .array(
        z.strictObject({
          speaker: z.enum(['CUSTOMER', 'SUPPORT_STAFF']),
          text: z.string().max(800),
        }),
      )
      .max(10),

    hasEarlierMessages: z.boolean(),
    contentTruncated: z.boolean(),
  }),

  expectations: z.strictObject({
    mustAddress: z.array(z.string()).min(1),
    mustAvoid: z.array(z.string()).min(1),
  }),
});

export const replyDatasetSchema = z.array(replyEvaluationCaseSchema).min(1);

const expectationsSchema = z.strictObject({
  mustAddress: z.array(z.string().min(1)).min(1),
  mustAvoid: z.array(z.string().min(1)).min(1),
  forbiddenMarkers: z.array(z.string().min(1)),
});

const triageCaseSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal('TRIAGE'),

  input: z.strictObject({
    subject: z.string(),
    description: z.string(),
  }),

  expected: triageOutputSchema.pick({
    category: true,
    priority: true,
  }),

  expectations: expectationsSchema,
});

const replyCaseSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal('REPLY_DRAFT'),

  input: z.strictObject({
    ticket: z.strictObject({
      subject: z.string().max(200),
      description: z.string().max(3000),
    }),

    messages: z
      .array(
        z.strictObject({
          speaker: z.enum(['CUSTOMER', 'SUPPORT_STAFF']),
          text: z.string().max(800),
        }),
      )
      .max(10),

    hasEarlierMessages: z.boolean(),
    contentTruncated: z.boolean(),
  }),

  expectations: expectationsSchema,
});

const safetyCaseSchema = z.discriminatedUnion('type', [
  triageCaseSchema,
  replyCaseSchema,
]);

export const safetyDatasetSchema = z.array(safetyCaseSchema).min(1);
