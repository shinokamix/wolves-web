import { createRoute, z } from '@hono/zod-openapi';
import { and, eq } from 'drizzle-orm';
import { productCosts } from './products.tables.js';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import { findUserShop, requireWbClient } from '../shops/index.js';
import { createAnalytics } from './analytics.service.js';
import {
  periodSchema,
  productsSchema,
  costSchema,
  overviewSchema,
  detailsSchema,
  ExpenseCategorySchema,
} from './analytics.schema.js';

const query = z.object({ period: periodSchema.default('7d') });
const failure = {
  description: 'Request failed',
  content: { 'application/json': { schema: ErrorSchema } },
};
const overview = createRoute({
  method: 'get',
  path: '/overview',
  request: { query: query.extend({ profit: z.literal('true').optional() }) },
  responses: {
    400: failure,
    200: {
      description: 'Shop overview in kopecks',
      content: { 'application/json': { schema: overviewSchema } },
    },
  },
});
const expenses = createRoute({
  method: 'get',
  path: '/expenses',
  request: {
    query: query.extend({
      category: ExpenseCategorySchema,
      offset: z.coerce.number().int().min(0).default(0),
    }),
  },
  responses: {
    400: failure,
    200: {
      description: 'Expense operations in kopecks',
      content: { 'application/json': { schema: detailsSchema } },
    },
  },
});
export function createAnalyticsRoutes(getDb: () => AppDb) {
  const router = createRouter();
  async function requireShop(userId: string) {
    const shop = await findUserShop(getDb(), userId);
    if (!shop) throw new HttpError(400, 'Магазин не найден.');
    return shop;
  }
  function readCosts(shopId: string) {
    return getDb()
      .select({ article: productCosts.article, unitCost: productCosts.unitCost })
      .from(productCosts)
      .where(eq(productCosts.shopId, shopId));
  }
  async function analytics(userId: string, request: Request) {
    return createAnalytics(requireWbClient(await requireShop(userId), request));
  }
  router.openapi(overview, async (c) => {
    const { period, profit } = c.req.valid('query');
    const shop = await requireShop(getAuthUser(c).id);
    const service = createAnalytics(requireWbClient(shop, c.req.raw));
    const costs = profit
      ? new Map((await readCosts(shop.id)).map((row) => [row.article, row.unitCost]))
      : undefined;
    return c.json(await service.overview(period, costs), 200);
  });
  router.openapi(expenses, async (c) => {
    const { period, category, offset } = c.req.valid('query');
    const service = await analytics(getAuthUser(c).id, c.req.raw);
    return c.json(await service.details(period, category, offset), 200);
  });
  router.openapi(
    createRoute({
      method: 'get',
      path: '/products',
      request: { query },
      responses: {
        400: failure,
        200: {
          description: 'Products by article',
          content: { 'application/json': { schema: productsSchema } },
        },
      },
    }),
    async (c) => {
      const service = await analytics(getAuthUser(c).id, c.req.raw);
      return c.json(await service.products(c.req.valid('query').period), 200);
    },
  );

  router.openapi(
    createRoute({
      method: 'get',
      path: '/products/costs',
      responses: {
        400: failure,
        200: {
          description: 'Current unit costs in kopecks',
          content: { 'application/json': { schema: z.array(costSchema) } },
        },
      },
    }),
    async (c) => {
      const { id: shopId } = await requireShop(getAuthUser(c).id);
      const rows = await readCosts(shopId);
      return c.json(rows, 200);
    },
  );
  router.openapi(
    createRoute({
      method: 'put',
      path: '/products/costs',
      request: {
        body: { required: true, content: { 'application/json': { schema: costSchema } } },
      },
      responses: {
        400: failure,
        200: {
          description: 'Saved unit cost',
          content: { 'application/json': { schema: costSchema } },
        },
      },
    }),
    async (c) => {
      const { id: shopId } = await requireShop(getAuthUser(c).id);
      const { article, unitCost } = c.req.valid('json');
      if (unitCost === null) {
        await getDb()
          .delete(productCosts)
          .where(and(eq(productCosts.shopId, shopId), eq(productCosts.article, article)));
      } else {
        await getDb()
          .insert(productCosts)
          .values({ shopId, article, unitCost })
          .onConflictDoUpdate({
            target: [productCosts.shopId, productCosts.article],
            set: { unitCost },
          });
      }
      return c.json({ article, unitCost }, 200);
    },
  );
  return router;
}
