import { z } from '@hono/zod-openapi';

export const ShopSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export type ShopDto = z.infer<typeof ShopSchema>;

export const ShopResponseSchema = z.object({
  shop: ShopSchema.nullable(),
});

export const SavedShopResponseSchema = z.object({
  shop: ShopSchema,
});

export const UpsertShopInputSchema = z.object({
  name: z.string().trim().min(1, 'Укажите название магазина').max(120),
});
