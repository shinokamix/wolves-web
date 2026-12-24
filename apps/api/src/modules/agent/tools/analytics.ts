import { tool } from 'langchain';
import { z } from 'zod';
import {
  metric,
  metricsQuery,
  operationsQuery,
  type createAnalytics,
  ExpenseBreakdownSchema,
  periodSchema,
} from '../../analytics/index.js';

export type Analytics = ReturnType<typeof createAnalytics>;

function amounts(data?: Record<string, number>) {
  if (!data) return undefined;
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value / 100]));
}

const range = z.object({ from: z.iso.date(), to: z.iso.date() });
const values = z.partialRecord(metric, z.number());
const summary = z.object({
  start: z.iso.date(),
  end: z.iso.date(),
  sales: z.number(),
  payout: z.number(),
  expenses: z.number(),
  unclassifiedCount: z.int().nonnegative(),
});
const overviewResult = z.object({
  unit: z.literal('RUB'),
  hasData: z.boolean(),
  current: summary,
  previous: summary.nullable(),
  expenses: z.record(ExpenseBreakdownSchema.keyof(), z.number()),
});
const metricsResult = z.object({
  unit: z.literal('RUB'),
  current: range,
  previous: range.nullable(),
  warnings: z.array(z.string()),
  totalRows: z.int(),
  offset: z.int(),
  rows: z
    .array(
      z.object({
        label: z.string(),
        current: values,
        previous: values.optional(),
        delta: values.optional(),
        changePercent: values.optional(),
      }),
    )
    .max(30),
});
const operationsResult = z.object({
  unit: z.literal('RUB'),
  range,
  total: z.int(),
  offset: z.int(),
  rows: z
    .array(
      z.object({
        id: z.string(),
        date: z.iso.date(),
        article: z.string().nullable(),
        operation: z.string(),
        amounts: z.record(metric, z.number()),
      }),
    )
    .max(20),
});
export function analyticsTools(analytics: Analytics) {
  return [
    tool(
      async ({ period }) => {
        const { current, previous, expenses, hasData } = await analytics.overview(period ?? '30d');
        function describe({ start, end, totals }: typeof current) {
          const { sales, payout, withheld, unclassifiedCount } = totals;
          return {
            start,
            end,
            ...amounts({ sales, payout, expenses: withheld }),
            unclassifiedCount,
          };
        }
        return JSON.stringify(
          overviewResult.parse({
            unit: 'RUB',
            hasData,
            current: describe(current),
            previous: previous && describe(previous),
            expenses: amounts(expenses),
          }),
        );
      },
      {
        name: 'get_overview',
        description:
          'Обзор магазина и структура расходов за завершённые дни, по умолчанию 30 дней.',
        schema: z.object({ period: periodSchema.optional() }),
      },
    ),
    tool(
      async (input) => {
        const result = await analytics.query(input);
        return JSON.stringify(
          metricsResult.parse({
            ...result,
            unit: 'RUB',
            rows: result.rows.map(({ label, current, previous, delta, changePercent }) => ({
              label,
              current: amounts(current),
              previous: amounts(previous),
              delta: amounts(delta),
              changePercent,
            })),
          }),
        );
      },
      {
        name: 'query_metrics',
        description:
          'Итоги в рублях. Для сравнения недель period=latest, compareWith=previous и groupBy=shop, article или operation. delta — изменение, changePercent — проценты. Для главных вкладов сортируй по absoluteDelta по убыванию. Для динамики groupBy=period без сравнения. Учитывай warnings.',
        schema: metricsQuery,
      },
    ),
    tool(
      async (input) => {
        const result = await analytics.operations(input);
        return JSON.stringify(
          operationsResult.parse({
            ...result,
            unit: 'RUB',
            rows: result.rows.map(({ amounts: data, ...row }) => ({
              ...row,
              amounts: amounts(data),
            })),
          }),
        );
      },
      {
        name: 'get_operations',
        description: 'Финансовые операции с датой и артикулом для проверки списаний.',
        schema: operationsQuery,
      },
    ),
  ];
}
