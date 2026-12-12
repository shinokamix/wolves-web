import { readFileSync } from 'node:fs';
import { Agent } from 'node:https';
import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { GigaChat } from 'langchain-gigachat';
import { z } from 'zod';
import type { ReportSummaryDto } from '../reports/index.js';
import { planSchema, type Plan } from './agent.schema.js';
import {
  analyze,
  groupPeriods,
  labels,
  operationWarning,
  rub,
  selectPeriods,
  type ExpenseStats,
  type Facts,
  type Period,
} from './agent.analysis.js';
import { inspectArticles, type ArticleStats } from './agent.articles.js';

const Research = Annotation.Root({
  question: Annotation<string>(),
  history: Annotation<Plan[]>(),
  reports: Annotation<ReportSummaryDto[]>(),
  stats: Annotation<ExpenseStats>(),
  articles: Annotation<ArticleStats>(),
  plan: Annotation<Plan>(),
  periods: Annotation<Period[]>(),
  facts: Annotation<Facts>(),
  answer: Annotation<string>(),
});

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
    maxTokens: 700,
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
        view: { type: 'string', enum: planSchema.shape.view.options, description: 'Вид разбора' },
        article: { type: 'string', description: 'Точный артикул из вопроса для article' },
      },
      required: ['metric', 'period', 'goal', 'view'],
    },
  });
  async function planRequest({ question, history, reports }: typeof Research.State) {
    const previous = history.find(
      (turn) => turn.metric !== 'conversation' && turn.metric !== 'unsupported',
    );
    const context = previous && {
      metric: previous.metric,
      period: previous.period,
      goal: previous.goal,
      focus: previous.focus,
    };
    const result = await planner.invoke([
      [
        'system',
        `Выбери показатель и цель нового вопроса. «Что улучшить?», «что проверить?», советы, выводы, подробный разбор, оценка магазина и поиск проблем — improve. «Почему?», причины изменений — explain. Иначе answer. Не наследуй цель.
Отчёт: summary, начисление: payout, прибыль: profit, расходы: expenses. Приветствие, тест, возможности: conversation. Недоступные даты, прогнозы и постороннее: unsupported. Без показателя для советов или причин — summary, для уточнения учитывай контекст.
Вид: overview по умолчанию, articles для разбора по товарам, article для конкретного артикула (скопируй код дословно), returns для возвратов и сторно продаж с metric sales. Исключения товаров и гипотетические пересчёты — unsupported.
За неделю latest, предыдущая previous, сравнение compare, динамика trend. Без периода для советов и причин latest, иначе all. При уточнении сохрани показатель и период, для найденной статьи используй focus. Для продолжения сравнения последнего периода с предыдущим выбери compare. Прошлый расчёт: ${JSON.stringify(context ?? null)}.`,
      ],
      ['human', question],
    ]);
    const parsed = planSchema.safeParse(result);
    if (!parsed.success) throw new AnalystError('format');
    const plan: Plan = parsed.data;
    if (plan.view === 'returns') plan.metric = 'sales';
    if (plan.view === 'article' && (!plan.article || !question.includes(plan.article)))
      delete plan.article;
    return { plan, periods: selectPeriods(plan, groupPeriods(reports)) };
  }

  async function calculate({ plan, periods, stats }: typeof Research.State) {
    const facts = await analyze(plan, periods, stats);
    return {
      facts,
      plan: { ...plan, focus: facts.focus },
    };
  }

  async function products({ plan, periods, articles, facts }: typeof Research.State) {
    const findings = await inspectArticles(plan, periods, articles);
    return {
      plan: plan.view === 'overview' ? plan : { ...plan, focus: plan.metric },
      facts:
        plan.view === 'overview'
          ? { ...facts, detail: [facts.detail, findings.text].join('\n\n') }
          : {
              context: findings.text,
              rows: findings.rows,
              warning: operationWarning(periods.flatMap(([, batch]) => batch)),
            },
    };
  }

  async function compose({ plan, facts, question }: typeof Research.State) {
    const conversation = plan.metric === 'conversation';
    let summary = facts.context;
    if (conversation || facts.focus) {
      const prompt = conversation
        ? 'Ты Wolves, аналитик продавца Wildberries. На приветствие ответь одной фразой. О возможностях расскажи на примерах: сравнение продаж и выплат, разбор расходов, возвраты по артикулам. Не утверждай ничего о результатах магазина.'
        : 'Ты Wolves, аналитик продавца Wildberries. Объясни главное изменение и связь показателей только по переданному расчёту. Не придумывай причины и прогнозы. Выплата — начисление, не прибыль. Суммы и проверки сервер добавит отдельно.';
      const response = await model.invoke([
        ['system', `${prompt} Пиши по-русски без Markdown, цифр, сумм и нумерации.`],
        ['human', conversation ? question : facts.context],
      ]);
      const text = response.text.trim();
      if (text && !/[\d₽]/u.test(text)) summary = text;
      else if (conversation) throw new AnalystError('format');
    }
    return { answer: [summary, facts.detail, facts.warning.trim()].filter(Boolean).join('\n\n') };
  }

  const graph = new StateGraph(Research)
    .addNode('planRequest', planRequest)
    .addNode('calculate', calculate)
    .addNode('products', products)
    .addNode('compose', compose)
    .addEdge(START, 'planRequest')
    .addConditionalEdges(
      'planRequest',
      ({ plan }) =>
        plan.view !== 'overview' && Object.hasOwn(labels, plan.metric) ? 'products' : 'calculate',
      ['products', 'calculate'],
    )
    .addConditionalEdges(
      'calculate',
      ({ plan, facts }) => (plan.goal !== 'answer' && facts.focus ? 'products' : 'compose'),
      ['products', 'compose'],
    )
    .addEdge('products', 'compose')
    .addEdge('compose', END)
    .compile();

  return async (
    question: string,
    history: Plan[],
    reports: ReportSummaryDto[],
    stats: ExpenseStats,
    articles: ArticleStats,
  ) => {
    const { plan, answer, facts, periods } = await graph.invoke({
      question,
      history,
      reports,
      stats,
      articles,
    });
    const sources = periods.flatMap(([label, batch]) =>
      batch.map(
        (report) =>
          `WB №${report.externalReportId} · ${label} · строк: ${report.lineCount}\nПродажи: ${rub(report.salesKopecks)} · Расходы: ${rub(report.salesKopecks - report.payoutKopecks)} · К выплате: ${rub(report.payoutKopecks)}`,
      ),
    );
    const suggestions: string[] = [];
    if (plan.view === 'overview' && facts.rows.length && !(facts.focus && plan.goal !== 'answer'))
      suggestions.push('Разбери этот показатель по артикулам');
    suggestions.push(
      plan.metric === 'sales' ? 'Покажи возвраты по товарам' : 'Сравни продажи за два периода',
    );
    return {
      plan,
      answer,
      rows: facts.rows,
      sources: facts.rows.length || plan.focus ? sources : [],
      suggestions,
    };
  };
}
