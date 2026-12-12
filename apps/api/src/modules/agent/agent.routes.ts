import { createRoute, z } from '@hono/zod-openapi';
import { desc, eq, sql } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import {
  countExpenseOperations,
  groupArticleOperations,
  listShopReports,
} from '../reports/index.js';
import { shopBrief } from './agent.analysis.js';
import { findUserShop } from '../shops/index.js';
import { turnSchema } from './agent.schema.js';
import { AnalystError, type createAnalyst } from './agent.service.js';
import { requestLimits, turns } from './agent.tables.js';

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

function wantsChart(question: string, count: number) {
  return (
    (count > 1 || /график|диаграмм|визуализиру/iu.test(question)) &&
    !/без\s+(?:график|диаграмм)|не\s+(?:нуж|надо|показывай|строй|добавляй|рисуй)|только текст/iu.test(
      question,
    )
  );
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
            brief: z.object({ label: z.string(), text: z.string() }).nullable(),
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
    200: { description: 'Saved answer', content: { 'application/json': { schema: turnSchema } } },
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
          .select({ id: turns.id, data: turns.data })
          .from(turns)
          .where(eq(turns.shopId, shop.id))
          .orderBy(desc(turns.id))
          .limit(100)
      : [];
    return context.json(
      {
        turns: history.toReversed().map(({ id, data }) => ({ id, ...data })),
        brief: shop ? shopBrief(await listShopReports(db, shop.id)) : null,
        aiEnabled: Boolean(analyst),
      },
      200,
    );
  });
  router.openapi(askRoute, async (context) => {
    if (!analyst) throw new HttpError(503, 'AI-аналитик не подключён.');
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    if (!shop) throw new HttpError(400, 'Сначала создайте магазин.');
    const reports = await listShopReports(db, shop.id);
    if (!reports.length) throw new HttpError(400, 'Сначала загрузите отчёт Wildberries.');
    const { question } = context.req.valid('json');
    const byShop = eq(turns.shopId, shop.id);
    await reserveRequest(db, shop.id);
    const recent = await db
      .select({ plan: turns.plan })
      .from(turns)
      .where(byShop)
      .orderBy(desc(turns.id))
      .limit(8);
    const { plan, answer, rows, sources, suggestions } = await analyst(
      question,
      recent.map((turn) => turn.plan),
      reports,
      (ids, category) => countExpenseOperations(db, shop.id, ids, category),
      (ids, metric) => groupArticleOperations(db, shop.id, ids, metric),
    ).catch((error: unknown) => {
      const reason = error instanceof AnalystError ? error.reason : 'unexpected';
      console.error('Analyst failed:', reason);
      if (reason === 'timeout')
        throw new HttpError(503, 'GigaChat не ответил вовремя. Попробуйте ещё раз.');
      if (reason === 'format')
        throw new HttpError(
          503,
          'Не удалось проверить ответ AI. Попробуйте переформулировать вопрос.',
        );
      if (reason === 'provider')
        throw new HttpError(503, 'GigaChat сейчас недоступен. Попробуйте позже.');
      throw new HttpError(503, 'Не удалось получить ответ AI. Повторите запрос.');
    });
    const data = {
      question,
      answer,
      sources,
      suggestions,
      rows: wantsChart(question, rows.length) ? rows : [],
    };
    const [saved] = await db
      .insert(turns)
      .values({ shopId: shop.id, plan, data })
      .returning({ id: turns.id });
    if (!saved) throw new Error('Failed to save answer');
    return context.json({ id: saved.id, ...data }, 200);
  });
  return router;
}
