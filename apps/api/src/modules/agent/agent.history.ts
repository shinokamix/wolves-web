import { and, desc, eq, sql } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import { HttpError } from '../../core/http.js';
import type { Turn } from './agent.schema.js';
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
    charts: data.charts,
    answer: data.answer,
    durationMs: data.durationMs,
  };
}

export async function listTurns(db: AppDb, shopId: string) {
  const rows = await db
    .select()
    .from(turns)
    .where(eq(turns.shopId, shopId))
    .orderBy(desc(turns.id))
    .limit(100);
  return rows.toReversed().map(displayTurn);
}
export async function loadHistory(db: AppDb, shopId: string) {
  const byShop = eq(turns.shopId, shopId);
  await reserveRequest(db, shopId);
  const [profile] = await db.select().from(memories).where(eq(memories.shopId, shopId));
  const previous = profile?.content ?? '';
  const history = async (term?: string) => {
    const rows = await db
      .select({
        question: sql<string>`${turns.data}->>'question'`,
        answer: sql<string>`left(${turns.data}->>'answer', 1200)`,
        charts: sql<Turn['charts']>`${turns.data}->'charts'`,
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
    return rows.map(({ question, answer, charts }) => {
      const ranges = charts?.flatMap((chart) => chart.range ?? []) ?? [];
      const chartPeriod = ranges.every((r) => r.from === ranges[0]?.from && r.to === ranges[0]?.to)
        ? ranges[0]
        : undefined;
      for (const chart of charts ?? []) {
        const total = chart.value === undefined ? '' : `, итог ${chart.value} ${chart.unit ?? ''}`;
        const articles =
          chart.articles && chart.articles.length > 1
            ? ', артикулы ' + chart.articles.join(', ')
            : '';
        answer += `\n[Показан график «${chart.title}»${articles}${total}]`;
      }
      return { question, answer, chartPeriod };
    });
  };
  return { history, previous };
}
export async function saveTurn(
  db: AppDb,
  shopId: string,
  previous: string,
  memory: string,
  data: Omit<Turn, 'id'>,
) {
  const [saved] = await db.transaction(async (tx) => {
    if (memory !== previous) {
      const updated = await tx
        .insert(memories)
        .values({ shopId, content: memory })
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
        shopId,
        context: {},
        data,
      })
      .returning();
  });
  if (!saved) throw new Error('Failed to save answer');
  return displayTurn(saved);
}
