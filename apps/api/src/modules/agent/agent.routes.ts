import { createRoute, z } from '@hono/zod-openapi';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import { createAnalytics } from '../analytics/index.js';
import { findUserShop, requireWbToken } from '../shops/index.js';
import { turnSchema, type Turn } from './agent.schema.js';
import type { createAnalyst } from './agent.service.js';
import { AnalystError } from './agent.model.js';
import { memories, requestLimits, turns } from './agent.tables.js';

async function reserveRequest(db: AppDb, shopId: string) {
  const expired = sql`${requestLimits.startedAt} <= now() - interval '1 minute'`;
  const [reserved] = await db
    .insert(requestLimits)
    .values({ shopId })
    .onConflictDoUpdate({
      target: requestLimits.shopId,
      set: {
        startedAt: sql`case when ${expired} then now() else ${requestLimits.startedAt} end`,
        requests: sql`case when ${expired} then 1 else ${requestLimits.requests} + 1 end`,
      },
      setWhere: sql`${expired} or ${requestLimits.requests} < 10`,
    })
    .returning({ requests: requestLimits.requests });
  if (!reserved) throw new HttpError(429, 'Слишком много вопросов. Попробуйте через минуту.');
}

function displayTurn({ id, data, createdAt }: typeof turns.$inferSelect): Turn {
  return {
    id,
    interrupted: data.interrupted,
    createdAt: data.createdAt ?? createdAt.getTime() - (data.durationMs ?? 0),
    question: data.question,
    preamble: data.preamble,
    answer: data.answer,
    durationMs: data.durationMs,
  };
}

const historyRoute = createRoute({
  method: 'get',
  path: '/',
  responses: {
    200: {
      description: 'Shop conversation',
      content: {
        'application/json': {
          schema: z.object({
            turns: z.array(turnSchema),
            aiEnabled: z.boolean(),
          }),
        },
      },
    },
  },
});
const failure = {
  description: 'Question rejected',
  content: { 'application/json': { schema: ErrorSchema } },
};
const askRoute = createRoute({
  method: 'post',
  path: '/',
  request: {
    body: {
      required: true,
      content: {
        'application/json': { schema: z.object({ question: z.string().trim().min(1).max(800) }) },
      },
    },
  },
  responses: {
    200: {
      description: 'Saved answer',
      content: {
        'application/json': { schema: turnSchema },
      },
    },
    400: failure,
    429: failure,
    503: failure,
  },
});

export function createAgentRoutes(getDb: () => AppDb, analyst: ReturnType<typeof createAnalyst>) {
  const router = createRouter({ strict: false });
  router.openapi(historyRoute, async (context) => {
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    const history = shop
      ? await db
          .select()
          .from(turns)
          .where(eq(turns.shopId, shop.id))
          .orderBy(desc(turns.id))
          .limit(100)
      : [];
    return context.json(
      {
        turns: history.toReversed().map(displayTurn),
        aiEnabled: Boolean(analyst),
      },
      200,
    );
  });
  router.openapi(askRoute, async (context) => {
    if (!analyst) throw new HttpError(503, 'AI-аналитик не подключён.');
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    if (!shop) throw new HttpError(400, 'Подключите Wildberries в настройках.');
    const token = requireWbToken(shop);
    const { question } = context.req.valid('json');
    const byShop = eq(turns.shopId, shop.id);
    await reserveRequest(db, shop.id);
    const [profile] = await db.select().from(memories).where(eq(memories.shopId, shop.id));
    const previous = profile?.content ?? '';
    const history = async (term?: string) =>
      db
        .select({
          question: sql<string>`${turns.data}->>'question'`,
          answer: sql<string>`left(${turns.data}->>'answer', 1200)`,
        })
        .from(turns)
        .where(
          and(
            byShop,
            sql`(${turns.data}->>'interrupted') is distinct from 'true'`,
            term
              ? sql`strpos(lower((${turns.data}->>'question') || ' ' || (${turns.data}->>'answer')), lower(${term})) > 0`
              : undefined,
          ),
        )
        .orderBy(desc(turns.id))
        .limit(term ? 4 : 8);
    const createdAt = Date.now();
    const signal = context.req.raw.signal;
    const { answer, memory, preamble, durationMs } = await analyst({
      question,
      history,
      memory: previous,
      signal,
      analytics: createAnalytics(token, signal),
    }).catch((error: unknown) => {
      if (signal.aborted) throw new HttpError(503, 'Запрос отменён.');
      if (error instanceof HttpError) throw error;
      const reason = error instanceof AnalystError ? error.reason : 'unexpected';
      console.error('Analyst failed:', reason);
      if (reason === 'rate_limit')
        throw new HttpError(429, 'Достигнут лимит запросов GigaChat. Повторите позже.');
      if (reason === 'timeout')
        throw new HttpError(503, 'GigaChat не ответил вовремя. Попробуйте ещё раз.');
      if (reason === 'format')
        throw new HttpError(503, 'Модель не завершила ответ. Попробуйте ещё раз.');
      if (reason === 'provider')
        throw new HttpError(503, 'GigaChat сейчас недоступен. Попробуйте позже.');
      throw new HttpError(503, 'Не удалось получить ответ AI. Повторите запрос.');
    });
    if (signal.aborted) throw new HttpError(503, 'Запрос отменён.');
    const [saved] = await db.transaction(async (tx) => {
      if (memory !== previous) {
        const updated = await tx
          .insert(memories)
          .values({ shopId: shop.id, content: memory })
          .onConflictDoUpdate({
            target: memories.shopId,
            set: { content: memory },
            setWhere: eq(memories.content, previous),
          })
          .returning({ shopId: memories.shopId });
        if (!updated.length)
          throw new HttpError(503, 'Память магазина изменилась. Повторите запрос.');
      }
      return tx
        .insert(turns)
        .values({
          shopId: shop.id,
          context: {},
          data: { question, answer, preamble, durationMs, createdAt },
        })
        .returning();
    });
    if (!saved) throw new Error('Failed to save answer');
    return context.json(displayTurn(saved), 200);
  });
  return router;
}
