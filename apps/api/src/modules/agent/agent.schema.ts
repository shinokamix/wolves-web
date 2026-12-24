import { z } from '@hono/zod-openapi';

export const turnSchema = z.object({
  id: z.number(),
  interrupted: z.boolean().optional(),
  createdAt: z.number().optional(),
  question: z.string(),
  preamble: z.string().optional(),
  answer: z.string(),
  durationMs: z.number().optional(),
});

export type Turn = z.infer<typeof turnSchema>;
