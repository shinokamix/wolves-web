import { z } from '@hono/zod-openapi';
import { metric } from '../analytics/index.js';

const chartMetric = z.enum([...metric.options, 'orders', 'stocks']);
export const chartSchema = z.object({
  title: z.string().trim().min(1).max(300),
  type: z.enum(['line', 'bar']),
  metric: chartMetric,
  articles: z.array(z.string().trim().min(1).max(200)).max(30),
  range: z.object({ from: z.iso.date(), to: z.iso.date() }).optional(),
  value: z.number(),
  unit: z.string().trim().min(1).max(16),
  points: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.number(),
      }),
    )
    .min(1)
    .max(180),
});

export type ChartData = z.infer<typeof chartSchema>;

export const turnSchema = z.object({
  id: z.number(),
  interrupted: z.boolean().optional(),
  createdAt: z.number().optional(),
  question: z.string(),
  preamble: z.string().optional(),
  // Older charts were saved without metadata, a headline value or a unit.
  charts: z
    .array(chartSchema.partial({ metric: true, articles: true, value: true, unit: true }))
    .max(2)
    .optional(),
  answer: z.string(),
  durationMs: z.number().optional(),
});

export type Turn = z.infer<typeof turnSchema>;
