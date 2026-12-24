import { z } from '@hono/zod-openapi';

export const ShopSchema = z.object({
  id: z.string(),
  wbMock: z.boolean(),
  wbTokenCheckedAt: z.string().nullable(),
  wbTokenRejected: z.boolean(),
  wbTokenExpiresAt: z.string().nullable(),
});

export type ShopDto = z.infer<typeof ShopSchema>;

export const ShopResponseSchema = z.object({
  shop: ShopSchema,
});

export const ShopLookupSchema = z.object({
  shop: ShopSchema.nullable(),
});

export const WbTokenInputSchema = z.object({
  token: z.string().trim().min(1, 'Введите токен WB').max(8192, 'Слишком длинный токен WB'),
});
