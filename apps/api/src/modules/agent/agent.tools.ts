import { tool } from 'langchain';
import { z } from 'zod';
import { wbMock } from '../../core/wb.js';
import {
  metric,
  metricsQuery,
  operationsQuery,
  type createAnalytics,
  dates,
  period as periodFields,
  periodSchema,
} from '../analytics/index.js';

import { products, stocks, orderCounts } from '../wb/index.js';

export type Analytics = ReturnType<typeof createAnalytics>;

function amounts(data?: Record<string, number>) {
  if (!data) return undefined;
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value / 100]));
}

const articleSchema = z.string().trim().min(1).optional();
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
        return JSON.stringify({
          unit: 'RUB',
          hasData,
          current: describe(current),
          previous: previous && describe(previous),
          expenses: amounts(expenses),
        });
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
        return JSON.stringify({
          ...result,
          unit: 'RUB',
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
        });
      },
      {
        name: 'query_metrics',
        description:
          'Итоги и сравнения в рублях. Для сравнения недель period=latest, compareWith=previous и groupBy=shop, article или operation. Для динамики по дням groupBy=period без сравнения.',
        schema: metricsQuery,
      },
    ),
    tool(
      async (input) => {
        const result = await analytics.operations(input);
        return JSON.stringify({
          ...result,
          unit: 'RUB',
          rows: result.rows.map(({ amounts: data, ...row }) => ({
            ...row,
            amounts: amounts(data),
          })),
        });
      },
      {
        name: 'get_operations',
        description: 'Финансовые операции с датой и артикулом для проверки списаний.',
        schema: operationsQuery,
      },
    ),
    ...(wbMock ? demoTools(analytics) : []),
  ];
}

function demoTools(analytics: Analytics) {
  return [
    tool(
      ({ article }) => JSON.stringify(products.filter((p) => !article || p.article === article)),
      {
        name: 'get_products',
        description: 'Каталог товаров и цены в рублях.',
        schema: z.object({ article: articleSchema }),
      },
    ),
    tool(({ article }) => JSON.stringify(stocks.filter((p) => !article || p.article === article)), {
      name: 'get_stocks',
      description: 'Текущие остатки по складам в штуках.',
      schema: z.object({ article: articleSchema }),
    }),
    tool(
      (input) => {
        const range = dates(input);
        return JSON.stringify({
          range,
          byArticle: orderCounts(range.from, range.to, input.article),
        });
      },
      {
        name: 'get_orders',
        description: 'Количество заказов и возвратов по артикулам за период.',
        schema: z.object({ ...periodFields, article: articleSchema }),
      },
    ),
    tool(
      async () => {
        const { current } = await analytics.overview('7d');
        return JSON.stringify({
          unpaidRub: current.totals.payout / 100,
          from: current.start,
          to: current.end,
        });
      },
      {
        name: 'get_balance',
        description:
          'Демобаланс. В демомагазине ещё не выплачены начисления за последние 7 завершённых дней.',
        schema: z.object({}),
      },
    ),
  ];
}
