import { wbMock } from '../../core/wb.js';
import crypto from 'node:crypto';
import { createRoute } from '@hono/zod-openapi';
import { and, eq, isNull } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import {
  ShopLookupSchema,
  ShopResponseSchema,
  WbTokenInputSchema,
  type ShopDto,
} from './shops.schema.js';
import { shops, type ShopRow } from './shops.tables.js';
import { decryptToken, encryptToken, tokenClaims, verifyToken } from './wb-token.service.js';

function connectedSeller(shop: ShopRow) {
  if (shop.wbSellerId || !shop.wbTokenEncrypted) return shop.wbSellerId;
  if (shop.wbTokenEncrypted.startsWith('demo:')) return 'demo';
  return tokenClaims(decryptToken(shop.wbTokenEncrypted, shop.id)).sid;
}

function toShopDto(row: ShopRow): ShopDto {
  return {
    id: row.id,
    wbMock,
    wbTokenCheckedAt: row.wbTokenCheckedAt?.toISOString() ?? null,
    wbTokenRejected:
      row.wbTokenRejected ||
      Boolean(row.wbTokenEncrypted && row.wbTokenEncrypted.startsWith('demo:') !== wbMock),
    wbTokenExpiresAt: row.wbTokenExpiresAt?.toISOString() ?? null,
  };
}

export async function findUserShop(db: AppDb, userId: string): Promise<ShopRow | null> {
  const [row] = await db.select().from(shops).where(eq(shops.userId, userId)).limit(1);
  return row ?? null;
}

export async function getOrCreateUserShop(db: AppDb, userId: string): Promise<ShopRow> {
  const existing = await findUserShop(db, userId);
  if (existing) return existing;

  const [created] = await db
    .insert(shops)
    .values({ id: crypto.randomUUID(), userId })
    .onConflictDoNothing({ target: shops.userId })
    .returning();
  const shop = created ?? (await findUserShop(db, userId));
  if (!shop) throw new HttpError(500, 'Не удалось создать магазин');
  return shop;
}

const unauthorized = {
  description: 'Unauthorized',
  content: { 'application/json': { schema: ErrorSchema } },
};

const getShopRoute = createRoute({
  method: 'get',
  path: '/',
  responses: {
    200: {
      description: 'Current user’s shop, or null if none exists',
      content: { 'application/json': { schema: ShopLookupSchema } },
    },
    401: unauthorized,
  },
});

const ensureShopRoute = createRoute({
  method: 'put',
  path: '/',
  responses: {
    200: {
      description: 'Create the shop if missing and return it',
      content: { 'application/json': { schema: ShopResponseSchema } },
    },
    401: unauthorized,
  },
});

const tokenError = {
  description: 'Token error',
  content: { 'application/json': { schema: ErrorSchema } },
};
const tokenResponses = {
  204: { description: 'Connection updated' },
  401: tokenError,
  404: tokenError,
};
const verificationResponses = {
  ...tokenResponses,
  400: tokenError,
  409: tokenError,
  429: tokenError,
  503: tokenError,
};

const connect = createRoute({
  method: 'put',
  path: '/wb-token',
  request: {
    body: { required: true, content: { 'application/json': { schema: WbTokenInputSchema } } },
  },
  responses: verificationResponses,
});
const check = createRoute({
  method: 'post',
  path: '/wb-token/check',
  responses: verificationResponses,
});
const disconnect = createRoute({ method: 'delete', path: '/wb-token', responses: tokenResponses });

// A concurrent replacement or disconnect must win over an in-flight WB request.
function unchangedToken(shop: ShopRow) {
  return and(
    eq(shops.id, shop.id),
    shop.wbSellerId ? eq(shops.wbSellerId, shop.wbSellerId) : isNull(shops.wbSellerId),
    shop.wbTokenEncrypted
      ? eq(shops.wbTokenEncrypted, shop.wbTokenEncrypted)
      : isNull(shops.wbTokenEncrypted),
  );
}

export function requireWbToken(shop: ShopRow | null) {
  if (
    !shop?.wbTokenEncrypted ||
    !shop.wbTokenExpiresAt ||
    shop.wbTokenRejected ||
    shop.wbTokenExpiresAt.getTime() <= Date.now() ||
    shop.wbTokenEncrypted.startsWith('demo:') !== wbMock
  )
    throw new HttpError(400, 'Подключите Wildberries в настройках.');
  return wbMock ? 'demo' : decryptToken(shop.wbTokenEncrypted, shop.id);
}

export function createShopRoutes(getDb: () => AppDb) {
  const router = createRouter();

  router.openapi(getShopRoute, async (context) => {
    const shop = await findUserShop(getDb(), getAuthUser(context).id);
    return context.json({ shop: shop ? toShopDto(shop) : null }, 200);
  });

  router.openapi(ensureShopRoute, async (context) => {
    const shop = await getOrCreateUserShop(getDb(), getAuthUser(context).id);
    return context.json({ shop: toShopDto(shop) }, 200);
  });

  router.openapi(connect, async (context) => {
    const shop = await getOrCreateUserShop(getDb(), getAuthUser(context).id);
    const { token } = context.req.valid('json');
    const { sellerId, expiresAt } = await verifyToken(token);
    const existing = connectedSeller(shop);
    if (existing && existing !== sellerId)
      throw new HttpError(400, 'Для другого магазина WB используйте отдельный аккаунт Pulse.');
    const [updated] = await getDb()
      .update(shops)
      .set({
        wbTokenEncrypted: wbMock ? 'demo:' + crypto.randomUUID() : encryptToken(token, shop.id),
        wbSellerId: sellerId,
        wbTokenExpiresAt: expiresAt,
        wbTokenCheckedAt: new Date(),
        wbTokenRejected: false,
        updatedAt: new Date(),
      })
      .where(unchangedToken(shop))
      .returning({ id: shops.id });
    if (!updated) throw new HttpError(409, 'Подключение уже изменилось. Повторите попытку.');

    return context.body(null, 204);
  });

  router.openapi(check, async (context) => {
    const shop = await findUserShop(getDb(), getAuthUser(context).id);
    if (!shop?.wbTokenEncrypted) throw new HttpError(404, 'Сначала подключите токен WB.');
    if (shop.wbTokenEncrypted.startsWith('demo:') !== wbMock)
      throw new HttpError(400, 'Подключите магазин заново после смены режима.');
    const token = wbMock ? 'demo' : decryptToken(shop.wbTokenEncrypted, shop.id);
    let rejection: HttpError | undefined;
    try {
      await verifyToken(token);
    } catch (error) {
      if (!(error instanceof HttpError) || error.status !== 400) throw error;
      rejection = error;
    }
    const [updated] = await getDb()
      .update(shops)
      .set(
        rejection
          ? { wbTokenRejected: true }
          : { wbTokenCheckedAt: new Date(), wbTokenRejected: false },
      )
      .where(unchangedToken(shop))
      .returning({ id: shops.id });
    if (!updated) throw new HttpError(409, 'Подключение уже изменилось. Повторите проверку.');
    if (rejection) throw rejection;
    return context.body(null, 204);
  });

  router.openapi(disconnect, async (context) => {
    const shop = await findUserShop(getDb(), getAuthUser(context).id);
    if (!shop) throw new HttpError(404, 'Магазин не найден.');
    const [updated] = await getDb()
      .update(shops)
      .set({
        wbSellerId: connectedSeller(shop),
        wbTokenEncrypted: null,
        wbTokenExpiresAt: null,
        wbTokenCheckedAt: null,
        wbTokenRejected: false,
        updatedAt: new Date(),
      })
      .where(unchangedToken(shop))
      .returning({ id: shops.id });
    if (!updated) throw new HttpError(409, 'Подключение уже изменилось. Повторите попытку.');
    return context.body(null, 204);
  });

  return router;
}
