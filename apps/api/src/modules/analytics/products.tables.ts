import type { TaxSettings } from './tax.js';
import { jsonb, integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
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

export const shopTaxes = pgTable('shop_taxes', {
  shopId: text('shop_id')
    .primaryKey()
    .references(() => shops.id, { onDelete: 'cascade' }),
  settings: jsonb('settings').$type<TaxSettings>().notNull(),
});
