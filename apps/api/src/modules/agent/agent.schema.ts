import { z } from '@hono/zod-openapi';

export const turnSchema = z.object({
  id: z.number(),
  question: z.string(),
  answer: z.string(),
  rows: z.array(z.object({ label: z.string(), kopecks: z.number().int() })),
});

export type Turn = z.infer<typeof turnSchema>;
