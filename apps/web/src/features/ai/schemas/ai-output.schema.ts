import { z } from "zod";

import { TICKET_CATEGORIES, TICKET_PRIORITIES } from "@/features/tickets/types";

export const triageOutputSchema = z.strictObject({
  category: z.enum(TICKET_CATEGORIES),
  priority: z.enum(TICKET_PRIORITIES),
  summary: z.string().trim().min(1).max(500),
});

export const replyDraftOutputSchema = z.strictObject({
  draft: z.string().trim().min(1).max(4000),
});

export type TriageOutput = z.infer<typeof triageOutputSchema>;

export type ReplyDraftOutput = z.infer<typeof replyDraftOutputSchema>;
