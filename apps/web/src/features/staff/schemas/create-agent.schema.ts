import { z } from "zod";

export const createAgentSchema = z.object({
  name: z.string().trim().min(1).max(100),

  email: z.string().trim().toLowerCase().email().max(254),

  password: z.string().min(8).max(128),
});

export type CreateAgentFormValues = z.infer<typeof createAgentSchema>;
