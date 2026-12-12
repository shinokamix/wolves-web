import { z } from '@hono/zod-openapi';

export const planSchema = z.object({
  metric: z.enum([
    'summary',
    'expenses',
    'sales',
    'payout',
    'logistics',
    'commission',
    'storage',
    'acceptance',
    'penalties',
    'deductions',
    'adjustments',
    'profit',
    'conversation',
    'unsupported',
  ]),
  period: z.enum(['all', 'latest', 'previous', 'compare', 'trend']),
  goal: z.enum(['answer', 'explain', 'improve']),
  view: z.enum(['overview', 'articles', 'article', 'returns']),
  article: z.string().max(200).optional(),
});

export type Plan = z.infer<typeof planSchema> & {
  focus?: z.infer<typeof planSchema>['metric'];
};

export const turnSchema = z.object({
  id: z.number(),
  question: z.string(),
  answer: z.string(),
  rows: z.array(z.object({ label: z.string(), kopecks: z.number().int() })),
  sources: z.array(z.string()).optional(),
  suggestions: z.array(z.string()).optional(),
});

export type Turn = z.infer<typeof turnSchema>;
