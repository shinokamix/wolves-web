import { tool } from 'langchain';
import type { StructuredToolInterface } from '@langchain/core/tools';
import { z } from 'zod';
import { dates, period } from '../../analytics/index.js';
import type { WbClient } from '../../wb/index.js';

const article = z.string().trim().min(1).max(200);
const filter = z.object({ article: article.optional() });
const quantity = z.int().nonnegative();
const products = z.array(z.object({ article, price: z.number() }));
const stocks = z.array(z.object({ article, warehouses: z.record(z.string(), quantity) }));
const rangeSchema = z.object({ from: z.iso.date(), to: z.iso.date() });
const orders = z.object({
  range: rangeSchema,
  byArticle: z.record(article, z.object({ orders: quantity, returns: quantity })),
});
const balance = rangeSchema.extend({ unpaidRub: z.number() });

export function marketplaceTools({ getProducts, getStocks, getOrders, getBalance }: WbClient) {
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
      tool(async (input) => JSON.stringify(stocks.parse(await getStocks(input.article))), {
        name: 'get_stocks',
        description:
          'Текущие остатки по артикулам. warehouses — количество в штуках на каждом складе.',
        schema: filter,
      }),
    );
  if (getOrders)
    tools.push(
      tool(
        async (input) => {
          const range = dates(input);
          const { byArticle } = await getOrders(range, input.article);
          return JSON.stringify(orders.parse({ range, byArticle }));
        },
        {
          name: 'get_orders',
          description: 'Количество заказов и возвратов по артикулам за период.',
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
