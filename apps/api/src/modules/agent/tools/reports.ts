import { tool } from 'langchain';
import { z } from 'zod';
import {
  metric,
  metricsQuery,
  operationsQuery,
  type createAnalytics,
  type AnalyticsResult,
} from '../../reports/index.js';

export type Analytics = ReturnType<typeof createAnalytics>;
type ReportResult = AnalyticsResult | Awaited<ReturnType<Analytics['overview']>> | string;

function amounts(data?: Record<string, number>) {
  if (!data) return undefined;
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value / 100]));
}

const periods = (sources: AnalyticsResult['sources']) => [
  ...new Set(sources.map((s) => s.periodStart + ' — ' + s.periodEnd)),
];

function describe(result: ReportResult) {
  if (typeof result === 'string') return { error: result };
  if (!('rows' in result)) return result;
  return {
    current: periods(result.sources),
    previous: periods(result.previousSources ?? []),
    unit: 'RUB',
    filters: result.filters,
    offset: result.offset,
    totalRows: result.totalRows,
    warnings: result.warnings,
    rows: result.rows.map(({ label, current, previous, delta }) => ({
      label,
      current: amounts(current),
      previous: amounts(previous),
      delta: amounts(delta),
      changePercent:
        delta &&
        Object.fromEntries(
          metric.options.flatMap((key) => {
            const base = previous?.[key];
            const value = delta[key];
            return base !== undefined && base > 0 && value !== undefined
              ? [[key, Number(((value * 100) / base).toFixed(2))]]
              : [];
          }),
        ),
    })),
  };
}

function report(result: ReportResult) {
  return JSON.stringify(describe(result));
}

export function reportTools(analytics: Analytics) {
  return [
    tool(async () => report(await analytics.overview()), {
      name: 'get_data_overview',
      description: 'Доступные отчётные периоды WB, число артикулов и полнота данных.',
      schema: z.object({}),
    }),
    tool(async (input) => report(await analytics.query(input)), {
      name: 'query_metrics',
      description:
        'Итоги и сравнения в рублях. Для сравнения последней недели с предыдущей укажи period=latest, compareWith=previous и groupBy=shop, article или operation. Группировка period применяется только для временного ряда без compareWith.',
      schema: metricsQuery,
    }),
    tool(async (input) => report(await analytics.operations(input)), {
      name: 'get_operations',
      description: 'Исходные строки отчётов с датой и артикулом для проверки отдельных списаний.',
      schema: operationsQuery,
    }),
  ];
}
