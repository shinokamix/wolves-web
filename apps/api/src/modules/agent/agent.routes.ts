import { createRoute, z } from '@hono/zod-openapi';
import type { AppDb } from '../../core/db.js';
import { createRouter, ErrorSchema, getAuthUser, HttpError } from '../../core/http.js';
import { findUserShop, requireWbClient } from '../shops/index.js';
import { turnSchema } from './agent.schema.js';
import type { createAnalyst } from './agent.service.js';
import { AnalystError } from './agent.model.js';
import { listTurns, loadHistory, saveTurn } from './agent.history.js';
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
    return context.json(
      { turns: shop ? await listTurns(db, shop.id) : [], aiEnabled: Boolean(analyst) },
      200,
    );
  });
  router.openapi(askRoute, async (context) => {
    if (!analyst) throw new HttpError(503, 'AI-аналитик не подключён.');
    const db = getDb();
    const shop = await findUserShop(db, getAuthUser(context).id);
    if (!shop) throw new HttpError(400, 'Подключите Wildberries в настройках.');
    const signal = context.req.raw.signal;
    const wb = requireWbClient(shop, context.req.raw);
    const { question } = context.req.valid('json');
    const { history, previous } = await loadHistory(db, shop.id);
    const createdAt = Date.now();
    const { answer, memory, preamble, durationMs } = await analyst({
      question,
      history,
      memory: previous,
      signal,
      wb,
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
    const saved = await saveTurn(db, shop.id, previous, memory, {
      question,
      answer,
      preamble,
      durationMs,
      createdAt,
    });
    return context.json(saved, 200);
  });
  return router;
}
