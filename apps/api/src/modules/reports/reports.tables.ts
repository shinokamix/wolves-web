// Schema only. Preserve historical data on db:push.
import {
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { shops } from '../shops/index.js';

export const reports = pgTable(
  'reports',
  {
    id: text('id').primaryKey(),
    shopId: text('shop_id')
      .notNull()
      .references(() => shops.id, { onDelete: 'cascade' }),
    externalReportId: text('external_report_id').notNull(),
    marketplace: text('marketplace').notNull().default('wb'),
    periodStart: text('period_start').notNull(),
    periodEnd: text('period_end').notNull(),
    lineCount: integer('line_count').notNull(),
    salesKopecks: bigint('sales_kopecks', { mode: 'number' }).notNull(),
    payoutKopecks: bigint('payout_kopecks', { mode: 'number' }).notNull(),
    breakdown: jsonb('breakdown'),
    unclassifiedCount: integer('unclassified_count').notNull().default(0),
    uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('reports_shop_external_id_uidx').on(
      table.shopId,
      table.marketplace,
      table.externalReportId,
    ),
    index('reports_shop_period_idx').on(table.shopId, table.periodEnd),
  ],
);

// Keep the legacy table in the schema so db:push preserves existing connections.
export const marketplaceConnections = pgTable(
  'marketplace_connections',
  {
    shopId: text('shop_id')
      .notNull()
      .references(() => shops.id, { onDelete: 'cascade' }),
    marketplace: text('marketplace').notNull(),
    accountId: text('account_id'),
    encryptedKey: text('encrypted_key'),
    pendingReport: jsonb('pending_report').$type<{
      id: string;
      period: { dateFrom: string; dateTo: string };
    }>(),
  },
  (table) => [primaryKey({ columns: [table.shopId, table.marketplace] })],
);

export const reportOperations = pgTable(
  'report_operations',
  {
    reportId: text('report_id')
      .notNull()
      .references(() => reports.id, { onDelete: 'cascade' }),
    sourceRow: integer('source_row').notNull(),
    data: jsonb('data').notNull(),
  },
  (table) => [uniqueIndex('report_operations_report_row_uidx').on(table.reportId, table.sourceRow)],
);

export const reportSyncs = pgTable(
  'report_syncs',
  {
    shopId: text('shop_id')
      .primaryKey()
      .references(() => shops.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    dateFrom: text('date_from').notNull(),
    dateTo: text('date_to').notNull(),
    status: text('status').notNull(),
    cursor: text('cursor').notNull(),
    partials: jsonb('partials').notNull(),
    processedRows: integer('processed_rows').notNull(),
    created: integer('created').notNull(),
    updated: integer('updated').notNull(),
    retries: integer('retries').notNull(),
    message: text('message'),
    nextRequestAt: timestamp('next_request_at', { withTimezone: true }).notNull(),
    lastSuccessAt: timestamp('last_success_at', { withTimezone: true }),
  },
  (table) => [index('report_syncs_due_idx').on(table.status, table.nextRequestAt)],
);

export const stagedOperations = pgTable(
  'staged_operations',
  {
    shopId: text('shop_id')
      .notNull()
      .references(() => reportSyncs.shopId, { onDelete: 'cascade' }),
    externalReportId: text('external_report_id').notNull(),
    externalRowId: text('external_row_id').notNull(),
    sourceRow: integer('source_row').notNull(),
    data: jsonb('data').notNull(),
  },
  (table) => [
    uniqueIndex('staged_operations_row_uidx').on(
      table.shopId,
      table.externalReportId,
      table.externalRowId,
    ),
  ],
);
