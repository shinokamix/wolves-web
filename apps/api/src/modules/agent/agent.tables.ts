import { index, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';
import { shops } from '../shops/index.js';
import type { Turn } from './agent.schema.js';

export const memories = pgTable('agent_memories', {
  shopId: text('shop_id')
    .primaryKey()
    .references(() => shops.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
});

export const requestLimits = pgTable('agent_request_limits', {
  shopId: text('shop_id')
    .primaryKey()
    .references(() => shops.id, { onDelete: 'cascade' }),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  requests: integer('requests').notNull().default(1),
});

export const turns = pgTable(
  'agent_turns',
  {
    id: serial('id').primaryKey(),
    shopId: text('shop_id')
      .notNull()
      .references(() => shops.id, { onDelete: 'cascade' }),
    // Existing turns use this column to distinguish stored series from visible charts.
    context: jsonb('plan')
      .$type<{ sources?: Record<string, string[]>; visualization?: string }>()
      .notNull(),
    data: jsonb('data').$type<Omit<Turn, 'id'>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('agent_shop_turn_idx').on(table.shopId, table.id)],
);
