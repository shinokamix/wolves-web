import { integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
import { shops } from '../shops/index.js';

export const productCosts = pgTable(
  'product_costs',
  {
    shopId: text('shop_id')
      .notNull()
      .references(() => shops.id, { onDelete: 'cascade' }),
    article: text('article').notNull(),
    unitCost: integer('unit_cost').notNull(),
  },
  (table) => [primaryKey({ columns: [table.shopId, table.article] })],
);
