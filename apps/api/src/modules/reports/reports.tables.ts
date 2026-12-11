import {
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type { ExpenseBreakdown, ReportOperation } from './reports.schema.js';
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
    breakdown: jsonb('breakdown').$type<ExpenseBreakdown>(),
    unclassifiedCount: integer('unclassified_count').notNull().default(0),
    uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('reports_shop_external_id_uidx').on(table.shopId, table.externalReportId),
    index('reports_shop_period_idx').on(table.shopId, table.periodEnd),
  ],
);

export type ReportRow = typeof reports.$inferSelect;

export const reportOperations = pgTable(
  'report_operations',
  {
    reportId: text('report_id')
      .notNull()
      .references(() => reports.id, { onDelete: 'cascade' }),
    sourceRow: integer('source_row').notNull(),
    data: jsonb('data').$type<ReportOperation>().notNull(),
  },
  (table) => [uniqueIndex('report_operations_report_row_uidx').on(table.reportId, table.sourceRow)],
);
