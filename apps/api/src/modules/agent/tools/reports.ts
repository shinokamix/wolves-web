import { tool, type ToolRuntime } from 'langchain';
import { z } from 'zod';
import {
  metricsQuery,
  operationsQuery,
  type createAnalytics,
  type AnalyticsResult,
} from '../../reports/index.js';

export type Analytics = ReturnType<typeof createAnalytics>;
type Runtime = ToolRuntime<unknown, { analytics: Analytics; nextRef: () => string }>;
export type Evidence = {
  ref: string;
  result: AnalyticsResult | Awaited<ReturnType<Analytics['overview']>> | string;
};

function evidence({ context }: Runtime, result: Evidence['result']): [string, Evidence] {
  const ref = context.nextRef();
  const content =
    typeof result === 'object' && 'rows' in result
      ? {
          current: [...new Set(result.sources.map((s) => s.periodStart + ' — ' + s.periodEnd))],
          previous: [
            ...new Set(result.previousSources?.map((s) => s.periodStart + ' — ' + s.periodEnd)),
          ],
          unit: 'RUB',
          filters: result.filters,
          rows: result.rows.map(({ label, current, previous, delta }) => ({
            label,
            current: rubles(current),
            previous: rubles(previous),
            delta: rubles(delta),
          })),
          offset: result.offset,
          totalRows: result.totalRows,
          warnings: result.warnings,
        }
      : result;
  return [
    JSON.stringify(typeof result === 'string' ? { error: result } : { ref, result: content }),
    { ref, result },
  ];
}
function rubles(amounts?: Record<string, number>) {
  if (!amounts) return undefined;
  return Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, value / 100]));
}
export const reportTools = [
  tool(
    async (_, runtime: Runtime) => evidence(runtime, await runtime.context.analytics.overview()),
    {
      name: 'get_data_overview',
      description:
        'Доступные отчётные периоды WB, число артикулов и полнота данных. Используй, если нужно выяснить доступность данных.',
      schema: z.object({}),
      responseFormat: 'content_and_artifact',
    },
  ),
  tool(
    async (input, runtime: Runtime) =>
      evidence(runtime, await runtime.context.analytics.query(input)),
    {
      name: 'query_metrics',
      description:
        'Итоги, динамика и сравнение. Для любого вопроса об изменении используй compareWith=previous. В metrics укажи, что показать, в filters — по чему отбирать. Все суммы в рублях, включая фильтры.',
      extras: {
        few_shot_examples: [
          {
            request: 'Почему у товара A12 снизилось начисление?',
            params: {
              period: 'latest',
              groupBy: 'article',
              articles: ['A12'],
              metrics: [
                'sales',
                'payout',
                'commission',
                'logistics',
                'storage',
                'deductions',
                'penalties',
                'acceptance',
                'adjustments',
              ],
              compareWith: 'previous',
            },
          },
          {
            request: 'Покажи логистику товаров с продажами выше 500 рублей',
            params: {
              period: 'latest',
              groupBy: 'article',
              metrics: ['logistics'],
              filters: [{ metric: 'sales', field: 'current', op: 'gt', value: 500 }],
            },
          },
          {
            request: 'У каких товаров выросла комиссия?',
            params: {
              period: 'latest',
              groupBy: 'article',
              metrics: ['commission'],
              compareWith: 'previous',
              filters: [{ metric: 'commission', field: 'delta', op: 'gt', value: 0 }],
            },
          },
        ],
      },
      schema: metricsQuery,
      responseFormat: 'content_and_artifact',
    },
  ),
  tool(
    async (input, runtime: Runtime) =>
      evidence(runtime, await runtime.context.analytics.operations(input)),
    {
      name: 'get_operations',
      description:
        'Проверить отдельные строки исходных отчётов WB с датой, артикулом, номером отчёта и строки. Для итогов используй query_metrics.',
      schema: operationsQuery,
      extras: {
        few_shot_examples: [
          {
            request: 'Проверь списания за хранение по B42',
            params: { article: 'B42', period: 'latest', metric: 'storage' },
          },
        ],
      },
      responseFormat: 'content_and_artifact',
    },
  ),
];
