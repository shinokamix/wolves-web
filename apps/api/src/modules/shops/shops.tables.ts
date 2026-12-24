import { boolean, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { user } from '../auth/index.js';

export const shops = pgTable(
  'shops',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    wbSellerId: text('wb_seller_id'),
    wbTokenEncrypted: text('wb_token_encrypted'),
    wbTokenExpiresAt: timestamp('wb_token_expires_at', { withTimezone: true }),
    wbTokenCheckedAt: timestamp('wb_token_checked_at', { withTimezone: true }),
    wbTokenRejected: boolean('wb_token_rejected').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('shops_user_id_uidx').on(table.userId)],
);

export type ShopRow = typeof shops.$inferSelect;
