import { tool, type ToolRuntime } from 'langchain';
import type { ReportSummaryDto } from '../../reports/index.js';
import { planSchema, type Plan } from '../agent.schema.js';
import {
  analyze,
  groupPeriods,
  operationWarning,
  selectPeriods,
  type ExpenseStats,
  type Facts,
} from '../agent.analysis.js';
import { inspectArticles, type ArticleStats } from '../agent.articles.js';

type Finding = { plan: Plan; facts: Facts; content: string };
const query = planSchema.extend({
  period: planSchema.shape.period.describe(
    'latest — последний период, previous — предыдущий, compare — два разных периода, trend — динамика, all — все периоды вместе.',
  ),
  visualization: planSchema.shape.visualization.describe(
    'chart для запрошенного графика этого показателя, иначе none.',
  ),
});
const overviewSchema = query.omit({ view: true, article: true }).extend({
  metric: planSchema.shape.metric
    .exclude(['conversation', 'unsupported'])
    .describe(
      'summary — продажи, расходы и выплата вместе. sales — продажи, payout — начисление к выплате.',
    ),
});
const productsSchema = query.extend({
  metric: planSchema.shape.metric.exclude(['conversation', 'unsupported', 'profit']),
  view: planSchema.shape.view.exclude(['overview']),
});

function render({ context, detail, warning }: Facts) {
  return [context, detail, warning.trim()].filter(Boolean).join('\n\n');
}

export type ReportSource = {
  reports: () => Promise<ReportSummaryDto[]>;
  stats: ExpenseStats;
  articles: ArticleStats;
};

export function createAnalysis({ reports, stats, articles }: ReportSource) {
  let periodsByDate: Promise<ReturnType<typeof groupPeriods>> | undefined;
  const findings: Finding[] = [];
  async function calculate(plan: Plan) {
    periodsByDate ??= reports().then(groupPeriods);
    const groups = await periodsByDate;
    if (plan.view === 'returns') plan.metric = 'sales';
    if (findings.some((item) => item.plan.visualization === 'chart' && item.facts.rows.length))
      plan.visualization = 'none';
    const periods = selectPeriods(plan, groups);
    let facts: Facts;
    if (!groups.length) {
      facts = { context: 'Для расчёта загрузите отчёт Wildberries.', warning: '', rows: [] };
    } else if (plan.view === 'overview') {
      facts = await analyze(plan, periods, stats);
    } else {
      const { text, rows } = await inspectArticles(plan, periods, articles);
      facts = {
        context: text,
        rows,
        warning: operationWarning(periods.flatMap(([, items]) => items)),
      };
    }
    const content = render(facts);
    const previous = findings.find((item) => item.content === content);
    if (previous) {
      if (plan.visualization === 'chart') previous.plan.visualization = 'chart';
      return 'Этот результат уже получен. Проверь другой показатель или заверши ответ.';
    }

    findings.push({ plan: { ...plan, focus: facts.focus }, facts, content });
    return JSON.stringify({ result: content, focus: facts.focus });
  }
  function result() {
    const chart = findings.find(
      (item) => item.plan.visualization === 'chart' && item.facts.rows.length,
    );
    const last = findings.at(-1);
    const plan: Plan =
      chart?.plan ??
      (last
        ? { ...last.plan, visualization: 'none' }
        : {
            metric: 'conversation',
            period: 'all',
            view: 'overview',
            goal: 'answer',
            visualization: 'none',
          });

    return {
      plan,
      hasData: findings.some((item) => item.facts.rows.length > 0),
      rows: chart?.facts.rows ?? [],
      details: findings.map(({ content }) => content),
    };
  }
  return { calculate, result };
}

type Runtime = ToolRuntime<unknown, { analysis: ReturnType<typeof createAnalysis> }>;
export const reportTools = [
  tool(
    (input, { context }: Runtime) => context.analysis.calculate({ ...input, view: 'overview' }),
    {
      name: 'report',
      description:
        'Сводка, расходы, сравнение периодов, динамика и причины изменений по отчётам WB.',
      schema: overviewSchema,
    },
  ),
  tool((input, { context }: Runtime) => context.analysis.calculate(input), {
    name: 'products',
    description: 'Разбивка по товарам (articles), возвраты (returns) или точный артикул (article).',
    schema: productsSchema,
  }),
];
