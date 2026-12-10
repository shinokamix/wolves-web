import { bigint, index, integer, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { shops } from '../shops/index.js';

export const reports = pgTable(
  'reports',
  {
    id: text('id').primaryKey(),
    shopId: text('shop_id')
      .notNull()
      .references(() => shops.id, { onDelete: 'cascade' }),
    externalReportId: text('external_report_id').notNull(),
    periodStart: text('period_start').notNull(),
    periodEnd: text('period_end').notNull(),
    lineCount: integer('line_count').notNull(),
    salesKopecks: bigint('sales_kopecks', { mode: 'number' }).notNull(),
    payoutKopecks: bigint('payout_kopecks', { mode: 'number' }).notNull(),
    uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('reports_shop_external_id_uidx').on(table.shopId, table.externalReportId),
    index('reports_shop_period_idx').on(table.shopId, table.periodEnd),
  ],
);

export type ReportRow = typeof reports.$inferSelect;
