import { tool } from 'langchain';
import type { StructuredToolInterface } from '@langchain/core/tools';
import { z } from 'zod';
import { dates, period } from '../../analytics/index.js';
import type { WbClient } from '../../wb/index.js';
import type { ChartSource } from './chart.js';

const article = z.string().trim().min(1).max(200);
const filter = z.object({ article: article.optional() });
const quantity = z.int().nonnegative();
const products = z.array(z.object({ article, price: z.number() }));
const stocksSchema = z.array(z.object({ article, warehouses: z.record(z.string(), quantity) }));
const rangeSchema = z.object({ from: z.iso.date(), to: z.iso.date() });
const ordersSchema = z.object({
  range: rangeSchema,
  byArticle: z.record(article, z.object({ orders: quantity, returns: quantity })),
  byDate: z.record(z.iso.date(), quantity),
});
const balance = rangeSchema.extend({ unpaidRub: z.number() });

export function marketplaceTools(
  { getProducts, getStocks, getOrders, getBalance }: WbClient,
  source?: ChartSource,
) {
  const tools: StructuredToolInterface[] = [];
  if (getProducts)
    tools.push(
      tool(async (input) => JSON.stringify(products.parse(await getProducts(input.article))), {
        name: 'get_products',
        description: 'Каталог товаров: артикул и цена в рублях.',
        schema: filter,
      }),
    );
  if (getStocks)
    tools.push(
      tool(
        async (input) => {
          const rows = stocksSchema.parse(await getStocks(input.article));
          if (source) {
            const totals = new Map<string, number>();
            for (const { warehouses } of rows)
              for (const [name, value] of Object.entries(warehouses))
                totals.set(name, (totals.get(name) ?? 0) + value);
            source.current = {
              articles: input.article ? [input.article] : [],
              rows: Array.from(totals, ([label, stocks]) => ({ label, current: { stocks } })),
            };
          }
          return JSON.stringify(rows);
        },
        {
          name: 'get_stocks',
          description:
            'Текущие остатки по артикулам. warehouses — количество в штуках на каждом складе. Для всего магазина пропусти article.',
          schema: filter,
        },
      ),
    );
  if (getOrders)
    tools.push(
      tool(
        async (input) => {
          const range = dates(input);
          const { byArticle, byDate } = await getOrders(range, input.article);
          const result = ordersSchema.parse({ range, byArticle, byDate });
          if (source) {
            source.current = {
              articles: input.article ? [input.article] : [],
              range,
              rows: Object.entries(result.byDate).map(([label, orders]) => ({
                label,
                current: { orders },
              })),
            };
          }
          return JSON.stringify({ ...result, byDateArticle: input.article ?? 'Весь магазин' });
        },
        {
          name: 'get_orders',
          description:
            'Количество заказов и возвратов в штуках. Для всего магазина пропусти article. Для продаж используй query_metrics с sales. Для графика заказов одного товара передай article и используй byDate — число заказов по дням. Отсутствующая дата в пределах периода означает ноль заказов.',
          schema: filter.extend(period),
        },
      ),
    );
  if (getBalance)
    tools.push(
      tool(
        async () => {
          const { from, to, unpaidKopecks } = await getBalance();
          return JSON.stringify(balance.parse({ from, to, unpaidRub: unpaidKopecks / 100 }));
        },
        {
          name: 'get_balance',
          description: 'Невыплаченные начисления в рублях и период начислений.',
          schema: z.object({}),
        },
      ),
    );
  return tools;
}
