import { z } from "zod";

export const createTicketSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(5, "Subject must contain at least 5 characters")
    .max(150, "Subject is too long"),

  description: z
    .string()
    .trim()
    .min(10, "Description must contain at least 10 characters")
    .max(5000, "Description is too long"),
});

export type CreateTicketFormValues = z.infer<typeof createTicketSchema>;
