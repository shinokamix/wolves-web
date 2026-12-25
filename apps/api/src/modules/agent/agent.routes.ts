import { readAccounting } from '../analytics/index.js';
import { createRoute, z } from '@hono/zod-openapi';
import { stream } from 'hono/streaming';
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
const agentEvent = z.union([
  z.object({ status: z.string() }),
  z.object({ turn: turnSchema }),
  ErrorSchema,
]);
const askRoute = createRoute({
  method: 'post',
  path: '/',
  request: {
    body: {
      required: true,
      content: {
        'application/json': {
          schema: z.object({
            question: z.string().trim().min(1).max(800),
            charts: z.boolean().optional(),
            tax: z.literal(true).optional(),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Saved answer',
      content: {
        'application/json': { schema: turnSchema },
        'text/x-ndjson': { schema: agentEvent },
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
    const { question, charts: chartsEnabled, tax } = context.req.valid('json');
    const { history, previous } = await loadHistory(db, shop.id);
    const createdAt = Date.now();
    const run = async (onStatus?: (message: string) => Promise<void>) => {
      const { answer, memory, charts, durationMs } = await analyst({
        question,
        chartsEnabled,
        accounting: tax ? await readAccounting(db, shop.id) : undefined,
        onStatus,
        history,
        memory: previous,
        signal,
        wb,
      }).catch((error: unknown) => {
        if (signal.aborted) throw new HttpError(503, 'Запрос отменён.');
        if (error instanceof HttpError) throw error;
        const reason = error instanceof AnalystError ? error.reason : 'unexpected';
        if (reason === 'steps')
          throw new HttpError(
            503,
            'Не удалось завершить анализ за один запрос. Уточните период или выберите один показатель.',
          );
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
      return saveTurn(db, shop.id, previous, memory, {
        question,
        answer,
        charts,
        durationMs,
        createdAt,
      });
    };
    if (context.req.header('Accept') !== 'text/x-ndjson') return context.json(await run(), 200);
    context.header('Content-Type', 'text/x-ndjson');
    context.header('X-Accel-Buffering', 'no');
    return stream(context, async (output) => {
      const send = async (event: z.infer<typeof agentEvent>) => {
        await output.writeln(JSON.stringify(event));
      };
      try {
        const turn = await run((status) => send({ status }));
        await send({ turn });
      } catch (error) {
        if (signal.aborted) return;
        if (!(error instanceof HttpError)) console.error(error);
        await send({
          error:
            error instanceof HttpError
              ? error.message
              : 'Не удалось получить ответ AI. Повторите запрос.',
        });
      }
    });
  });
  return router;
}
