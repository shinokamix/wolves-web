import crypto from 'node:crypto';
import { createRoute } from '@hono/zod-openapi';
import { and, eq, isNull } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import {
  SavedShopResponseSchema,
  ShopResponseSchema,
  UpsertShopInputSchema,
  WbTokenInputSchema,
  type ShopDto,
} from './shops.schema.js';
import { shops, type ShopRow } from './shops.tables.js';
import { decryptToken, encryptToken, verifyToken } from './wb-token.service.js';

function toShopDto(row: ShopRow): ShopDto {
  return {
    id: row.id,
    name: row.name,
    wbTokenCheckedAt: row.wbTokenCheckedAt?.toISOString() ?? null,
    wbTokenRejected: row.wbTokenRejected,
    wbTokenExpiresAt: row.wbTokenExpiresAt?.toISOString() ?? null,
  };
}

export async function findUserShop(db: AppDb, userId: string): Promise<ShopRow | null> {
  const [row] = await db.select().from(shops).where(eq(shops.userId, userId)).limit(1);
  return row ?? null;
}

const getShopRoute = createRoute({
  method: 'get',
  path: '/',
  responses: {
    200: {
      description: 'Active shop for the current user',
      content: {
        'application/json': {
          schema: ShopResponseSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

const upsertShopRoute = createRoute({
  method: 'put',
  path: '/',
  request: {
    body: {
      required: true,
      content: {
        'application/json': {
          schema: UpsertShopInputSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Created or updated shop',
      content: {
        'application/json': {
          schema: SavedShopResponseSchema,
        },
      },
    },
    400: {
      description: 'Validation failed',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorSchema } },
    },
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
    shop.wbTokenEncrypted
      ? eq(shops.wbTokenEncrypted, shop.wbTokenEncrypted)
      : isNull(shops.wbTokenEncrypted),
  );
}

export function createShopRoutes(getDb: () => AppDb, wbFetch: typeof fetch) {
  const router = createRouter();

  router.openapi(getShopRoute, async (context) => {
    const user = getAuthUser(context);
    const shop = await findUserShop(getDb(), user.id);
    return context.json({ shop: shop ? toShopDto(shop) : null }, 200);
  });

  router.openapi(upsertShopRoute, async (context) => {
    const user = getAuthUser(context);
    const input = context.req.valid('json');
    const db = getDb();
    const existing = await findUserShop(db, user.id);

    if (existing) {
      const [updated] = await db
        .update(shops)
        .set({
          name: input.name,
          updatedAt: new Date(),
        })
        .where(eq(shops.id, existing.id))
        .returning();
      if (!updated) {
        throw new HttpError(500, 'Не удалось обновить магазин');
      }
      return context.json({ shop: toShopDto(updated) }, 200);
    }

    const [created] = await db
      .insert(shops)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        name: input.name,
      })
      .returning();

    if (!created) {
      throw new HttpError(500, 'Не удалось создать магазин');
    }

    return context.json({ shop: toShopDto(created) }, 200);
  });

  router.openapi(connect, async (context) => {
    const shop = await findUserShop(getDb(), getAuthUser(context).id);
    if (!shop) throw new HttpError(404, 'Сначала сохраните магазин.');
    const { token } = context.req.valid('json');
    const wbTokenExpiresAt = await verifyToken(token, wbFetch);
    const [updated] = await getDb()
      .update(shops)
      .set({
        wbTokenEncrypted: encryptToken(token, shop.id),
        wbTokenExpiresAt,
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
    const token = decryptToken(shop.wbTokenEncrypted, shop.id);
    let rejection: HttpError | undefined;
    try {
      await verifyToken(token, wbFetch);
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
    const [shop] = await getDb()
      .update(shops)
      .set({
        wbTokenEncrypted: null,
        wbTokenExpiresAt: null,
        wbTokenCheckedAt: null,
        wbTokenRejected: false,
        updatedAt: new Date(),
      })
      .where(eq(shops.userId, getAuthUser(context).id))
      .returning({ id: shops.id });
    if (!shop) throw new HttpError(404, 'Магазин не найден.');
    return context.body(null, 204);
  });

  return router;
}
