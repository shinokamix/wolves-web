import { createRoute, z } from '@hono/zod-openapi';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser } from '../../core/http.js';
import { findUserShop, requireWbToken } from '../shops/index.js';
import { createAnalytics } from './analytics.service.js';
import {
  periodSchema,
  overviewSchema,
  detailsSchema,
  ExpenseCategorySchema,
} from './analytics.schema.js';

const query = z.object({ period: periodSchema.default('30d') });
const failure = {
  description: 'Request failed',
  content: { 'application/json': { schema: ErrorSchema } },
};
const overview = createRoute({
  method: 'get',
  path: '/overview',
  request: { query },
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
  async function analytics(userId: string, signal: AbortSignal) {
    return createAnalytics(requireWbToken(await findUserShop(getDb(), userId)), signal);
  }
  router.openapi(overview, async (c) => {
    const service = await analytics(getAuthUser(c).id, c.req.raw.signal);
    return c.json(await service.overview(c.req.valid('query').period), 200);
  });
  router.openapi(expenses, async (c) => {
    const { period, category, offset } = c.req.valid('query');
    const service = await analytics(getAuthUser(c).id, c.req.raw.signal);
    return c.json(await service.details(period, category, offset), 200);
  });
  return router;
}
