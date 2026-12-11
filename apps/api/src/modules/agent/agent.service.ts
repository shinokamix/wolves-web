import { readFileSync } from 'node:fs';
import { Agent } from 'node:https';
import { GigaChat } from 'langchain-gigachat';
import { z } from 'zod';
import type { ReportSummaryDto } from '../reports/index.js';
import { planSchema, type Plan } from './agent.schema.js';
import { analyze, type ExpenseStats } from './agent.analysis.js';

export class AnalystError extends Error {
  constructor(public reason: 'timeout' | 'provider' | 'format') {
    super(reason);
  }
}

const providerError = z.object({
  code: z.string().optional(),
  response: z.object({ status: z.number() }).optional(),
});

class PrivateGigaChat extends GigaChat {
  protected override async completionWithRetry(
    request: Parameters<GigaChat['completionWithRetry']>[0],
  ) {
    const { _client: client } = this;
    if (!client) throw new AnalystError('provider');
    for (let attempt = 0; ; attempt++) {
      try {
        return await client.chat(request);
      } catch (error) {
        const { code, response } = providerError.safeParse(error).data ?? {};
        const timeout = code === 'ECONNABORTED' || code === 'ETIMEDOUT';
        const transient = timeout || code === 'ECONNRESET' || (response?.status ?? 0) >= 500;
        console.warn('GigaChat request failed', {
          attempt: attempt + 1,
          status: response?.status,
          timeout,
        });
        if (attempt || !transient) throw new AnalystError(timeout ? 'timeout' : 'provider');
      }
    }
  }
}

export function createAnalyst() {
  if (!process.env.LLM_API_KEY) return null;
  const model = new PrivateGigaChat({
    credentials: process.env.LLM_API_KEY,
    model: process.env.LLM_MODEL || 'GigaChat-3-Ultra',
    scope: process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS',
    baseUrl: process.env.LLM_BASE_URL || 'https://api.giga.chat/v1',
    httpsAgent: new Agent({
      keepAlive: true,
      ca: readFileSync(new URL('../../certs/russian-trusted-root-ca.pem', import.meta.url)),
    }),
    maxRetries: 0,
    maxTokens: 400,
    temperature: 0.2,
    timeout: 25,
  });
  const planner = model.withStructuredOutput({
    name: 'analyze_reports',
    description: 'Выбрать финансовый показатель и отчётный период для ответа продавцу Wildberries.',
    parameters: {
      type: 'object',
      properties: {
        metric: {
          type: 'string',
          enum: planSchema.shape.metric.options,
          description: 'Показатель',
        },
        period: { type: 'string', enum: planSchema.shape.period.options, description: 'Период' },
        goal: {
          type: 'string',
          enum: planSchema.shape.goal.options,
          description: 'answer для фактов, explain для причин, improve для рекомендаций',
        },
      },
      required: ['metric', 'period', 'goal'],
    },
  });
  return async (
    question: string,
    history: Plan[],
    reports: ReportSummaryDto[],
    stats: ExpenseStats,
  ) => {
    const previous = history.find(
      (turn) => turn.metric !== 'conversation' && turn.metric !== 'unsupported',
    );
    const result = await planner.invoke([
      [
        'system',
        `Выбери показатель и цель нового вопроса. «Что улучшить?», «что проверить?», советы, выводы — improve. «Почему?», причины изменений — explain. Иначе answer. Не наследуй цель.
Отчёт: summary, начисление: payout, прибыль: profit, расходы: expenses. Приветствие, тест, возможности: conversation. Недоступные даты, артикулы, прогнозы и постороннее: unsupported. Без показателя для советов или причин — summary, для уточнения учитывай контекст.
За неделю latest, предыдущая previous, сравнение compare, динамика trend. Без периода для советов и причин latest, иначе all. Для продолжения используй прошлый показатель и период: ${previous ? JSON.stringify({ metric: previous.metric, period: previous.period }) : 'нет'}.`,
      ],
      ['human', question],
    ]);
    const parsed = planSchema.safeParse(result);
    if (!parsed.success) throw new AnalystError('format');
    const plan = parsed.data;
    const facts = await analyze(plan, reports, stats);
    const keys = Object.keys(facts.values);
    if (plan.metric !== 'conversation' && !facts.detail && !keys.length)
      return { plan, answer: facts.context, rows: facts.rows };
    const request = facts.detail
      ? 'Сформулируй только главный вывод о суммах и динамике. Проверки и рекомендации уже подготовлены отдельно. Не добавляй советов, предположений или иных причин.'
      : 'Объясни результат продавцу, сохрани смысл и соответствие меток показателям.';
    const prompt = `Ты Wolves, аналитик продавца Wildberries. Ответь кратко по-русски без Markdown, только по расчёту. Не запрашивай данные. Не выдумывай причин. Выплата — начисление, не прибыль и не поступление в банк.
Сохрани каждую метку в квадратных скобках дословно. Сервер подставит даты и суммы с валютой. Не пиши цифры и валюту сам.`;
    for (const instruction of [
      'Ответь на вопрос.',
      'Перефразируй только расчёт, не пропускай ни одной метки.',
    ]) {
      const response =
        plan.metric === 'conversation'
          ? await model.invoke([
              [
                'system',
                `Ты Wolves, аналитик продавца Wildberries. Ответь кратко по-русски, без Markdown, цифр и нумерации. На приветствие или проверку связи ответь одной фразой. Если спрашивают о возможностях, приведи пару примеров вопросов о загруженных отчётах: сравнение продаж и выплат за два последних периода, разбор роста расходов по статьям, график динамики по запросу. Не утверждай ничего о результатах магазина и не обещай действий вне этих возможностей.`,
              ],
              ['human', question],
            ])
          : await model.invoke([
              ['system', prompt],
              [
                'human',
                `${request}\nГотовый расчёт: ${facts.context}\n${instruction} Обязательные метки: ${keys.join(', ') || 'нет'}.`,
              ],
            ]);
      const text =
        plan.metric === 'conversation'
          ? response.text.trim().replace(/^\d+[.)][ \t]+/gmu, '• ')
          : response.text.trim();
      const markers: string[] = text.match(/\[[^\]]+\]/gu) ?? [];
      if (
        !text ||
        /[\d₽]/u.test(text) ||
        markers.length !== keys.length ||
        keys.some((key) => !markers.includes(key))
      )
        continue;
      const answer = text.replace(/\[[^\]]+\]/gu, (key) => facts.values[key] ?? '');
      return {
        plan,
        answer: [answer, facts.detail, facts.warning.trim()].filter(Boolean).join('\n\n'),
        rows: facts.rows,
      };
    }
    throw new AnalystError('format');
  };
}
