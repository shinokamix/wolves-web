import crypto from 'node:crypto';
import { createRoute } from '@hono/zod-openapi';
import { eq } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import {
  SavedShopResponseSchema,
  ShopResponseSchema,
  UpsertShopInputSchema,
  type ShopDto,
} from './shops.schema.js';
import { shops, type ShopRow } from './shops.tables.js';

function toShopDto(row: ShopRow): ShopDto {
  return {
    id: row.id,
    name: row.name,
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

export function createShopRoutes(getDb: () => AppDb) {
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

  return router;
}
