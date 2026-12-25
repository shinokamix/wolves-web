import { createRoute, z } from '@hono/zod-openapi';
import { and, eq } from 'drizzle-orm';
import { taxSettings, type TaxSettings } from './tax.js';
import { productCosts, shopTaxes } from './products.tables.js';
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
const taxQuery = query.extend({ tax: z.literal('true').optional() });
const failure = {
  description: 'Request failed',
  content: { 'application/json': { schema: ErrorSchema } },
};
const overview = createRoute({
  method: 'get',
  path: '/overview',
  request: { query: taxQuery.extend({ profit: z.literal('true').optional() }) },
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
function readCosts(db: AppDb, shopId: string) {
  return db
    .select({ article: productCosts.article, unitCost: productCosts.unitCost })
    .from(productCosts)
    .where(eq(productCosts.shopId, shopId));
}

async function readTax(db: AppDb, shopId: string): Promise<TaxSettings> {
  const [row] = await db.select().from(shopTaxes).where(eq(shopTaxes.shopId, shopId));
  return row?.settings ?? { mode: 'none', rate: 0, vat: 0 };
}
export async function readAccounting(db: AppDb, shopId: string) {
  const [settings, rows] = await Promise.all([readTax(db, shopId), readCosts(db, shopId)]);
  return { settings, costs: new Map(rows.map((row) => [row.article, row.unitCost])) };
}
export function createAnalyticsRoutes(getDb: () => AppDb) {
  const router = createRouter();
  async function requireShop(userId: string) {
    const shop = await findUserShop(getDb(), userId);
    if (!shop) throw new HttpError(400, 'Магазин не найден.');
    return shop;
  }
  const taxResponse = {
    200: {
      description: 'Shop tax settings',
      content: { 'application/json': { schema: taxSettings } },
    },
    400: failure,
  };
  router.openapi(
    createRoute({ method: 'get', path: '/tax', responses: taxResponse }),
    async (c) => {
      const shop = await requireShop(getAuthUser(c).id);
      return c.json(await readTax(getDb(), shop.id), 200);
    },
  );
  router.openapi(
    createRoute({
      method: 'put',
      path: '/tax',
      request: {
        body: { required: true, content: { 'application/json': { schema: taxSettings } } },
      },
      responses: taxResponse,
    }),
    async (c) => {
      const shop = await requireShop(getAuthUser(c).id);
      const settings = c.req.valid('json');
      await getDb()
        .insert(shopTaxes)
        .values({ shopId: shop.id, settings })
        .onConflictDoUpdate({ target: shopTaxes.shopId, set: { settings } });
      return c.json(settings, 200);
    },
  );
  async function analytics(userId: string, request: Request, tax?: 'true') {
    const shop = await requireShop(userId);
    return createAnalytics(
      requireWbClient(shop, request),
      tax ? await readAccounting(getDb(), shop.id) : undefined,
    );
  }
  router.openapi(overview, async (c) => {
    const { period, profit, tax } = c.req.valid('query');
    const shop = await requireShop(getAuthUser(c).id);
    const wb = requireWbClient(shop, c.req.raw);
    const service = createAnalytics(wb, tax ? await readAccounting(getDb(), shop.id) : undefined);
    const costs =
      profit && !tax
        ? new Map((await readCosts(getDb(), shop.id)).map((row) => [row.article, row.unitCost]))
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
      request: { query: taxQuery },
      responses: {
        400: failure,
        200: {
          description: 'Products by article',
          content: { 'application/json': { schema: productsSchema } },
        },
      },
    }),
    async (c) => {
      const { period, tax } = c.req.valid('query');
      const service = await analytics(getAuthUser(c).id, c.req.raw, tax);
      return c.json(await service.products(period), 200);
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
      const rows = await readCosts(getDb(), shopId);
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
