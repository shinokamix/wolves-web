import { createRoute, z } from '@hono/zod-openapi';
import { and, eq } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import { decryptToken, encryptToken, findUserShop } from '../shops/index.js';
import {
  fetchOzonDay,
  fetchYandexReport,
  generateYandexReport,
} from './marketplace-finance.client.js';
import {
  AdditionalMarketplaceSchema,
  ApiMarketplaceSchema,
  SyncPeriodSchema,
} from './reports.schema.js';
import { upsertParsedReports } from './reports.service.js';
import { marketplaceConnections, type MarketplaceConnection } from './reports.tables.js';

const statusSchema = z.object({
  marketplace: AdditionalMarketplaceSchema,
  accountId: z.string().nullable(),
  pendingPeriod: SyncPeriodSchema.nullable(),
});

const error = {
  description: 'Marketplace error',
  content: { 'application/json': { schema: ErrorSchema } },
};
const errors = { 400: error, 401: error, 404: error, 409: error, 429: error, 503: error };
const list = createRoute({
  method: 'get',
  path: '/marketplaces',
  responses: {
    200: {
      description: 'Marketplaces added to the current shop',
      content: { 'application/json': { schema: z.array(statusSchema) } },
    },
    401: error,
  },
});
const save = createRoute({
  method: 'put',
  path: '/marketplaces/{marketplace}',
  request: {
    params: z.object({ marketplace: AdditionalMarketplaceSchema }),
    body: {
      required: true,
      content: {
        'application/json': {
          schema: z.object({
            credentials: z
              .object({
                accountId: z
                  .string()
                  .trim()
                  .regex(/^[1-9]\d{0,14}$/, 'Введите числовой ID кабинета.'),
                apiKey: z
                  .string()
                  .trim()
                  .min(1)
                  .max(2048)
                  .regex(/^[\x21-\x7e]+$/, 'Проверьте формат API-ключа.'),
              })
              .nullish(),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Saved marketplace',
      content: { 'application/json': { schema: statusSchema } },
    },
    ...errors,
  },
});
const sync = createRoute({
  method: 'post',
  path: '/marketplaces/{marketplace}/sync',
  request: {
    params: z.object({ marketplace: ApiMarketplaceSchema }),
    body: { required: true, content: { 'application/json': { schema: SyncPeriodSchema } } },
  },
  responses: {
    200: {
      description: 'Marketplace import status',
      content: {
        'application/json': {
          schema: z.object({
            status: z.enum(['pending', 'completed']),
            imported: z.number().int().nonnegative(),
          }),
        },
      },
    },
    ...errors,
  },
});

function toStatus(row: MarketplaceConnection) {
  return {
    marketplace: row.marketplace,
    accountId: row.accountId,
    pendingPeriod: row.pendingReport?.period ?? null,
  };
}

function connectionKey(shopId: string, marketplace: MarketplaceConnection['marketplace']) {
  return and(
    eq(marketplaceConnections.shopId, shopId),
    eq(marketplaceConnections.marketplace, marketplace),
  );
}

export async function requireMarketplace(
  db: AppDb,
  shopId: string,
  marketplace: MarketplaceConnection['marketplace'],
) {
  const [connection] = await db
    .select()
    .from(marketplaceConnections)
    .where(connectionKey(shopId, marketplace));
  if (!connection) throw new HttpError(404, 'Сначала добавьте площадку в настройках.');
  return connection;
}

export function createMarketplaceRoutes(getDb: () => AppDb, request: typeof fetch) {
  const router = createRouter();
  router.openapi(list, async (context) => {
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    if (!shop) return context.json([], 200);
    const rows = await db
      .select()
      .from(marketplaceConnections)
      .where(eq(marketplaceConnections.shopId, shop.id));
    return context.json(rows.map(toStatus), 200);
  });

  router.openapi(save, async (context) => {
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    if (!shop) throw new HttpError(404, 'Сначала создайте магазин.');
    const { marketplace } = context.req.valid('param');
    const { credentials } = context.req.valid('json');
    if (credentials && !ApiMarketplaceSchema.safeParse(marketplace).success) {
      throw new HttpError(400, 'Для этой площадки доступна загрузка XLSX.');
    }
    const values = {
      accountId: credentials?.accountId ?? null,
      encryptedKey: credentials
        ? encryptToken(credentials.apiKey, `${shop.id}:${marketplace}`)
        : null,
      pendingReport: null,
    };
    const insert = db
      .insert(marketplaceConnections)
      .values({ shopId: shop.id, marketplace, ...values });
    const target = [marketplaceConnections.shopId, marketplaceConnections.marketplace];
    if (credentials === undefined) {
      await insert.onConflictDoNothing({ target });
      return context.json(toStatus(await requireMarketplace(db, shop.id, marketplace)), 200);
    }
    const [row] = await insert.onConflictDoUpdate({ target, set: values }).returning();
    if (!row) throw new Error('Failed to save marketplace connection');
    return context.json(toStatus(row), 200);
  });

  router.openapi(sync, async (context) => {
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    if (!shop) throw new HttpError(404, 'Магазин не найден.');
    const { marketplace } = context.req.valid('param');
    const period = context.req.valid('json');
    const days = (Date.parse(period.dateTo) - Date.parse(period.dateFrom)) / 86400000;
    if (days < 0 || days > 30 || (marketplace === 'ozon' && days > 0)) {
      throw new HttpError(
        400,
        marketplace === 'ozon' ? 'Выберите один день.' : 'Укажите период до 31 дня.',
      );
    }
    const where = connectionKey(shop.id, marketplace);
    const connection = await requireMarketplace(db, shop.id, marketplace);
    if (!connection.accountId || !connection.encryptedKey)
      throw new HttpError(400, 'Сохраните API-ключ в настройках.');
    const apiKey = decryptToken(connection.encryptedKey, `${shop.id}:${marketplace}`);
    const credentials = { accountId: connection.accountId, apiKey };
    const ensureUnchanged = (row: MarketplaceConnection | undefined) => {
      if (
        !row ||
        row.encryptedKey !== connection.encryptedKey ||
        row.pendingReport?.id !== connection.pendingReport?.id
      ) {
        throw new HttpError(409, 'Подключение или отчёт уже изменились. Обновите страницу.');
      }
    };
    const pending = connection.pendingReport;
    if (marketplace === 'yandex' && !pending) {
      await db.transaction(async (tx) => {
        const [row] = await tx.select().from(marketplaceConnections).where(where).for('update');
        ensureUnchanged(row);
        const id = await generateYandexReport(request, credentials, period);
        await tx.update(marketplaceConnections).set({ pendingReport: { id, period } }).where(where);
      });
      return context.json({ status: 'pending' as const, imported: 0 }, 200);
    }
    const result = pending
      ? await fetchYandexReport(request, apiKey, pending.id, pending.period)
      : {
          status: 'completed' as const,
          reports: await fetchOzonDay(request, credentials, period.dateFrom),
        };
    if (result.status === 'pending')
      return context.json({ status: 'pending' as const, imported: 0 }, 200);
    const imported = await db.transaction(async (tx) => {
      const [row] = await tx.select().from(marketplaceConnections).where(where).for('update');
      ensureUnchanged(row);
      if (pending)
        await tx.update(marketplaceConnections).set({ pendingReport: null }).where(where);
      if (result.status === 'completed') {
        return upsertParsedReports(tx, { shopId: shop.id, marketplace, parsed: result.reports });
      }
      return [];
    });
    if (result.status === 'failed')
      throw new HttpError(400, 'Яндекс Маркет не сформировал отчёт. Попробуйте меньший период.');
    return context.json({ status: 'completed' as const, imported: imported.length }, 200);
  });
  return router;
}
