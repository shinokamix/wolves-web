import { createRoute, z } from '@hono/zod-openapi';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import { findUserShop } from '../shops/index.js';
import {
  ExpenseCategorySchema,
  ReportOperationsResponseSchema,
  ReportsListResponseSchema,
  SyncPeriodSchema,
  SyncStatusSchema,
  UploadReportsResponseSchema,
} from './reports.schema.js';
import { listReportOperations, listShopReports, upsertParsedReports } from './reports.service.js';
import { parseWbXlsx } from './wb-xlsx.parser.js';
import { getSync, queueSync, runSync } from './reports-sync.service.js';

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

const listReportsRoute = createRoute({
  method: 'get',
  path: '/',
  responses: {
    200: {
      description: 'Uploaded realization reports for the active shop',
      content: {
        'application/json': {
          schema: ReportsListResponseSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

const operationsRoute = createRoute({
  method: 'get',
  path: '/{reportId}/operations',
  request: {
    params: z.object({ reportId: z.string().min(1) }),
    query: z.object({
      category: ExpenseCategorySchema,
      offset: z.coerce.number().int().min(0).max(10000000).default(0),
    }),
  },
  responses: {
    200: {
      description: 'Source operations contributing to an expense category',
      content: { 'application/json': { schema: ReportOperationsResponseSchema } },
    },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorSchema } } },
    404: {
      description: 'Report not found',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

const uploadReportRoute = createRoute({
  method: 'post',
  path: '/upload',
  request: {
    body: {
      required: true,
      content: {
        'multipart/form-data': {
          schema: z.object({
            file: z
              .custom<File>((value) => value instanceof File, {
                message: 'Прикрепите файл отчёта реализации (.xlsx)',
              })
              .openapi({
                type: 'string',
                format: 'binary',
              }),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Parsed and stored realization reports',
      content: {
        'application/json': {
          schema: UploadReportsResponseSchema,
        },
      },
    },
    400: {
      description: 'Invalid file or missing shop',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

const syncError = {
  description: 'Sync unavailable',
  content: { 'application/json': { schema: ErrorSchema } },
};
const syncStatusRoute = createRoute({
  method: 'get',
  path: '/sync',
  responses: {
    200: {
      description: 'Latest sync for the active shop',
      content: { 'application/json': { schema: z.object({ sync: SyncStatusSchema.nullable() }) } },
    },
    401: syncError,
  },
});
const startSyncRoute = createRoute({
  method: 'post',
  path: '/sync',
  request: {
    body: { required: true, content: { 'application/json': { schema: SyncPeriodSchema } } },
  },
  responses: {
    202: {
      description: 'Queued weekly reports',
      content: { 'application/json': { schema: SyncStatusSchema } },
    },
    400: syncError,
    401: syncError,
    409: syncError,
  },
});

export function createReportRoutes(getDb: () => AppDb, wbFetch: typeof fetch) {
  const router = createRouter();

  router.openapi(syncStatusRoute, async (context) => {
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    return context.json({ sync: shop ? await getSync(db, shop) : null }, 200);
  });
  router.openapi(startSyncRoute, async (context) => {
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    if (!shop) throw new HttpError(400, 'Сначала создайте магазин в настройках.');
    const sync = await queueSync(db, shop, context.req.valid('json'));
    void runSync(db, wbFetch, shop.id).catch(() => console.error('Failed to start WB sync'));
    return context.json(sync, 202);
  });

  router.openapi(listReportsRoute, async (context) => {
    const user = getAuthUser(context);
    const db = getDb();
    const shop = await findUserShop(db, user.id);
    if (!shop) {
      return context.json({ reports: [] }, 200);
    }
    const items = await listShopReports(db, shop.id);
    return context.json({ reports: items }, 200);
  });

  router.openapi(operationsRoute, async (context) => {
    const user = getAuthUser(context);
    const db = getDb();
    const shop = await findUserShop(db, user.id);
    if (!shop) throw new HttpError(404, 'Отчёт не найден');
    const { reportId } = context.req.valid('param');
    const { category, offset } = context.req.valid('query');
    return context.json(await listReportOperations(db, shop.id, reportId, category, offset), 200);
  });

  router.openapi(uploadReportRoute, async (context) => {
    const user = getAuthUser(context);
    const db = getDb();
    const shop = await findUserShop(db, user.id);
    if (!shop) {
      throw new HttpError(400, 'Сначала создайте магазин в настройках');
    }

    const { file: uploaded } = context.req.valid('form');
    if (!uploaded.name.toLowerCase().endsWith('.xlsx')) {
      throw new HttpError(
        400,
        'Поддерживаются только файлы .xlsx (детализация отчёта реализации Wildberries)',
      );
    }
    if (uploaded.size === 0) {
      throw new HttpError(400, 'Выбранный файл пустой');
    }
    if (uploaded.size > MAX_UPLOAD_BYTES) {
      throw new HttpError(400, 'Файл превышает лимит 20 МБ');
    }

    const buffer = await uploaded.arrayBuffer();
    const parsed = await parseWbXlsx(buffer);
    const saved = await upsertParsedReports(db, {
      shopId: shop.id,
      parsed,
    });

    return context.json({ uploaded: saved }, 200);
  });

  return router;
}
