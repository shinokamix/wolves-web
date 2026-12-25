import { tool } from 'langchain';
import { z } from 'zod';
import {
  metric,
  type TaxSettings,
  metricsQuery,
  operationsQuery,
  type createAnalytics,
  ExpenseBreakdownSchema,
  periodSchema,
} from '../../analytics/index.js';
import type { Period } from '../../wb/index.js';
import type { ChartSource } from './chart.js';

export type Analytics = ReturnType<typeof createAnalytics>;

function amounts(data?: Record<string, number>) {
  if (!data) return undefined;
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value / 100]));
}

function netAmounts({
  tax,
  profit,
  margin,
}: {
  tax?: number | null;
  profit?: number | null;
  margin?: number | null;
}) {
  return {
    tax: tax == null ? null : tax / 100,
    profit: profit == null ? null : profit / 100,
    margin,
  };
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
    .max(180),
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
export function analyticsTools(
  analytics: Analytics,
  source?: ChartSource,
  chartPeriod?: Period,
  settings?: TaxSettings,
) {
  return [
    tool(
      async ({ period, article }) => {
        const selected = period ?? (settings ? '7d' : '30d');
        if (settings && article) {
          const { from, to, rows } = await analytics.products(selected);
          const row = rows.find((item) => item.article === article);
          return JSON.stringify({
            unit: 'RUB',
            from,
            to,
            article,
            settings,
            hasData: !!row,
            ...(row && netAmounts(row)),
          });
        }
        const { current, expenses, hasData } = await analytics.overview(selected);
        const { sales, payout, withheld, unclassifiedCount } = current.totals;
        return JSON.stringify({
          ...overviewResult.parse({
            unit: 'RUB',
            hasData,
            current: {
              start: current.start,
              end: current.end,
              ...amounts({ sales, payout, expenses: withheld }),
              unclassifiedCount,
            },
            expenses: amounts(expenses),
          }),
          ...(settings && { settings, ...netAmounts(current.totals) }),
        });
      },
      {
        name: 'get_overview',
        description: settings
          ? 'Налог, чистая прибыль и маржа магазина или артикула, по умолчанию 7 дней.'
          : 'Обзор магазина и структура расходов за завершённые дни, по умолчанию 30 дней.',
        schema: z.object({
          period: periodSchema.optional(),
          ...(settings ? { article: z.string().trim().min(1).optional() } : {}),
        }),
      },
    ),
    tool(
      async (input) => {
        if (input.period === 'range' && (!input.from || !input.to))
          return JSON.stringify({
            error: 'Для period=range укажи обе даты from и to в формате YYYY-MM-DD.',
          });
        const daily = source && input.groupBy === 'period';
        const result = await analytics.query({
          ...input,
          period: input.period ?? 'range',
          ...(!input.period && !input.from && !input.to && chartPeriod),
          limit: input.limit ?? (daily ? 180 : input.groupBy === 'article' ? 30 : undefined),
        });
        const data = metricsResult.parse({
          ...result,
          unit: 'RUB',
          rows: result.rows.map(({ label, current, previous, delta, changePercent }) => ({
            label,
            current: amounts(current),
            previous: amounts(previous),
            delta: amounts(delta),
            changePercent,
          })),
        });
        if (daily && !input.filters?.length && result.rows.length === result.totalRows) {
          source.current = {
            range: result.current,
            articles: input.articles ?? [],
            rows: result.rows,
          };
          if (result.rows.length > 30 && !input.limit) {
            const { current, unit, warnings, totalRows } = data;
            const totals = Object.fromEntries(
              input.metrics.map((key) => [
                key,
                result.rows.reduce((sum, row) => sum + (row.current[key] ?? 0), 0) / 100,
              ]),
            );
            return JSON.stringify({
              current,
              unit,
              warnings,
              totalRows,
              totals,
              chartReady: true,
              note: 'Полный ряд доступен для графика. Для анализа по дням запроси данные с limit и offset. По одному итогу нельзя судить о динамике.',
            });
          }
        }
        if (data.offset || data.rows.length < data.totalRows)
          data.warnings.push(
            'Показана только часть выборки. Для полного анализа запроси остальные страницы через offset.',
          );
        return JSON.stringify(data);
      },
      {
        name: 'query_metrics',
        description:
          'Продажи (sales) и другие итоги в рублях. Для конкретного товара укажи articles. Для сравнения недель period=latest, compareWith=previous и groupBy=shop, article или operation. delta — изменение, changePercent — проценты. Для главных вкладов сортируй по absoluteDelta по убыванию. Для динамики groupBy=period без сравнения. Для ассортимента groupBy=article, до 30 строк за запрос. Проверяй totalRows и warnings.',
        schema: chartPeriod
          ? metricsQuery.extend({
              period: metricsQuery.shape.period
                .optional()
                .describe(
                  `Пропусти для уточнения по графику (${chartPeriod.from} — ${chartPeriod.to}). Задавай только для нового периода.`,
                ),
            })
          : metricsQuery,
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
