import type { countExpenseOperations, ReportSummaryDto } from '../reports/index.js';
import type { Plan, Turn } from './agent.schema.js';

const fees = {
  commission: 'Комиссия',
  logistics: 'Логистика',
  storage: 'Хранение',
  acceptance: 'Приёмка',
  penalties: 'Штрафы',
  deductions: 'Удержания',
  adjustments: 'Корректировки',
};
type Fee = keyof typeof fees;
const feeKeys = Object.keys(fees).filter((key): key is Fee => Object.hasOwn(fees, key));
export type ExpenseStats = (
  ids: string[],
  category: Fee,
) => ReturnType<typeof countExpenseOperations>;
const checks = {
  logistics:
    'Разделите прямую и обратную доставку, затем сравните стоимость по одинаковым артикулам. Так можно отличить изменение тарифа от изменения состава отправлений.',
  penalties:
    'Откройте штрафы в обзоре и сверьте основания и номера операций. Отдельно проверьте повторные списания за одно нарушение.',
  storage:
    'Сопоставьте дни платного хранения и объём остатков по складам, прежде чем менять объём поставки.',
  acceptance: 'Сверьте начисления за приёмку с датами поставок и коэффициентами складов.',
  commission: 'Сравните долю комиссии в продажах по одинаковым товарам с учётом возвратов.',
  deductions:
    'Раскройте удержания в обзоре и разделите их по основаниям. Не все удержания связаны с рекламой.',
  adjustments: 'Сверьте корректировки и компенсации с исходными операциями и датами начисления.',
};
const labels = {
  ...fees,
  sales: 'Продажи',
  payout: 'К выплате',
  expenses: 'Расходы WB',
  summary: 'К выплате',
};
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const dates = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });
const rub = (amount: number) => money.format(amount / 100).replace('-', '−');

type Facts = {
  context: string;
  detail?: string;
  values: Record<string, string>;
  warning: string;
  rows: Turn['rows'];
};

const message = (context: string): Facts => ({ context, values: {}, rows: [], warning: '' });

function total(batch: ReportSummaryDto[], key: keyof typeof labels) {
  return batch.reduce((sum, item) => {
    if (key === 'sales') return sum + item.salesKopecks;
    if (key === 'summary' || key === 'payout') return sum + item.payoutKopecks;
    if (key === 'expenses') return sum + item.salesKopecks - item.payoutKopecks;
    return sum + (item.breakdown?.[key] ?? 0);
  }, 0);
}

async function operationEvidence(
  category: Fee,
  before: ReportSummaryDto[],
  after: ReportSummaryDto[],
  stats: ExpenseStats,
) {
  const entries = await stats(
    [...before, ...after].map((report) => report.id),
    category,
  );
  const summarize = (batch: ReportSummaryDto[]) => {
    const ids = new Set(batch.map((report) => report.id));
    const matching = entries.filter((row) => ids.has(row.reportId));
    const count = matching.reduce((sum, row) => sum + row.entries, 0);
    const amount = matching.reduce((sum, row) => sum + row.kopecks, 0);
    if (!count || amount !== total(batch, category)) return null;
    return { count, amount, average: rub(Math.round(amount / count)) };
  };
  const old = summarize(before);
  const current = summarize(after);
  if (!current) return '';
  if (!old) return `${fees[category]}: строк со списаниями или корректировками — ${current.count}.`;
  const comparison = `${fees[category]}: ${old.count} → ${current.count} операций, в среднем ${old.average} → ${current.average} за операцию.`;
  if (category !== 'logistics' || old.amount <= 0 || current.amount <= old.amount)
    return comparison;
  const volume = Math.round(((current.count - old.count) * old.amount) / old.count);
  const cost = current.amount - old.amount - volume;
  if (volume <= 0 || cost <= 0) return comparison;
  return `${comparison}\nПри прежней средней стоимости дополнительные операции дали бы ${rub(volume)} роста. Остальные ${rub(cost)} связаны с ростом средней суммы.`;
}

type Period = [string, ReportSummaryDto[]];

const direction = (amount: number) =>
  amount > 0 ? 'рост' : amount < 0 ? 'снижение' : 'без изменений';
const difference = (amount: number) =>
  amount ? `${direction(amount)} на ${rub(Math.abs(amount))}` : 'без изменений';

async function review(
  metric: keyof typeof labels,
  current: Period,
  previous: Period | undefined,
  stats: ExpenseStats,
): Promise<Facts> {
  const [scope, after] = current;
  const before = previous?.[1] ?? [];
  const batch = [...after, ...before];
  const detailed = batch.every((report) => report.breakdown);
  const target = metric === 'summary' ? 'payout' : metric;
  const change = (key: keyof typeof labels) => total(after, key) - total(before, key);
  const delta = change(target);
  let context = `${labels[target]}: ${previous ? direction(delta) : 'нет предыдущего периода для сравнения'}.`;
  let figures = `${scope}. ${labels[target]}: ${rub(total(after, target))}.`;
  if (previous) figures += ` По сравнению с периодом ${previous[0]} — ${difference(delta)}.`;
  if (target === 'payout' && previous) {
    const sales = change('sales');
    const costs = change('expenses');
    if (sales < 0 && costs > 0) {
      context += ' Выплату уменьшили оба фактора: снижение продаж и рост расходов.';
    } else if (sales > 0 && costs < 0) {
      context += ' Выплату увеличили оба фактора: рост продаж и снижение расходов.';
    } else {
      context += ` Продажи: ${direction(sales)}. Расходы: ${direction(costs)}.`;
    }
    if (Math.abs(costs) > Math.abs(sales)) context += ' Главный фактор — изменение расходов.';
    if (Math.abs(costs) < Math.abs(sales)) context += ' Главный фактор — изменение продаж.';
    figures += ` Продажи: ${difference(sales)}. Расходы WB: ${difference(costs)}.`;
  }
  const warning = batch.some((report) => report.unclassifiedCount)
    ? 'Есть нераспознанные операции. Проверьте их в обзоре.'
    : '';
  const rows = [previous, current].flatMap((group) =>
    group ? [{ label: group[0], kopecks: total(group[1], target) }] : [],
  );
  const result = (detail: string): Facts => ({
    context,
    values: {},
    rows,
    warning,
    detail: `${figures}\n\n${detail}`,
  });
  if (target === 'sales')
    return result(
      'В отчёте продажи уже уменьшены на возвраты. Сравните отдельно продажи и возвраты, прежде чем делать вывод о спросе.',
    );
  if (!detailed)
    return result(
      'Для разбора по статьям не хватает детализации. Загрузите полные отчёты в обзоре.',
    );
  const focus = feeKeys.find((key) => key === target);
  const increases = feeKeys
    .filter((key) => change(key) > 0)
    .toSorted((left, right) => change(right) - change(left));
  const category = focus ?? increases[0];
  if (!category)
    return result(
      previous ? 'Роста ни по одной статье расходов нет.' : 'Положительных расходов в отчёте нет.',
    );
  if (!focus)
    context += ` ${previous ? 'Самый большой рост расходов' : 'Самая крупная статья расходов'}: ${fees[category]}.`;
  const drivers = focus
    ? ''
    : increases
        .slice(0, 2)
        .map((key) => `${fees[key]}: ${previous ? '+' : ''}${rub(change(key))}`)
        .join('; ');
  const evidence = await operationEvidence(category, before, after, stats);
  const detail = [drivers && `${drivers}.`, evidence, checks[category]]
    .filter(Boolean)
    .join('\n\n');
  return result(detail);
}

export async function analyze(
  { metric, period, goal }: Plan,
  reports: ReportSummaryDto[],
  stats: ExpenseStats,
): Promise<Facts> {
  if (metric === 'conversation') return message('Разговорное сообщение. Не делай расчётов.');
  if (metric === 'profit')
    return message(
      'Выплата WB — не чистая прибыль. Для расчёта не хватает себестоимости, налогов и других расходов. Могу показать сумму к выплате.',
    );
  if (metric === 'unsupported')
    return message(
      'Могу разобрать продажи, выплаты и расходы WB за все периоды, последний или предыдущий, а также сравнить динамику. Попробуйте уточнить вопрос.',
    );
  const periods = new Map<string, ReportSummaryDto[]>();
  for (const report of reports) {
    const label = dates
      .formatRange(new Date(report.periodStart), new Date(report.periodEnd))
      .replace(/\sг\.$/u, '');
    const group = periods.get(label) ?? [];
    group.push(report);
    periods.set(label, group);
  }
  const groups = [...periods];
  if (goal === 'improve' || goal === 'explain') {
    const index = period === 'previous' ? 1 : 0;
    const current = groups[index];
    if (!current) return message('Нет данных за запрошенный период.');
    if (
      Object.hasOwn(fees, metric) &&
      groups.slice(index, index + 2).some(([, items]) => items.some((item) => !item.breakdown))
    )
      return message('Нет детализации для расчёта этой статьи.');
    return review(metric, current, groups[index + 1], stats);
  }
  if (groups.length < 2 && (period === 'previous' || period === 'compare'))
    return message('Для сравнения нужен ещё один отчёт за другой период.');
  const selected =
    period === 'previous'
      ? groups.slice(1, 2)
      : period === 'latest'
        ? groups.slice(0, 1)
        : period === 'compare'
          ? groups.slice(0, 2)
          : groups;
  const items = selected.flatMap(([, group]) => group);
  if (
    metric !== 'sales' &&
    metric !== 'payout' &&
    metric !== 'summary' &&
    items.some((item) => !item.breakdown)
  )
    return message(
      'В отчётах нет полной детализации расходов. Загрузите файлы заново на странице обзора.',
    );
  const scope = selected.length === 1 && selected[0] ? selected[0][0] : 'все загруженные периоды';
  const warning = items.some((item) => item.unclassifiedCount)
    ? ' Есть нераспознанные операции — проверьте отчёты.'
    : '';
  if (period === 'trend' || period === 'compare') {
    const rows = selected
      .toReversed()
      .map(([label, group]) => ({ label, kopecks: total(group, metric) }));
    const first = rows[0];
    const last = rows.at(-1);
    if (!first || !last) return message('Нет отчётов за выбранный период.');
    if (rows.length === 1)
      return {
        context: `Есть только один период [период]. ${labels[metric]}: [сумма]. Динамику оценить нельзя.`,
        values: { '[период]': first.label, '[сумма]': rub(first.kopecks) },
        rows,
        warning,
      };
    const delta = last.kopecks - first.kopecks;
    const change =
      delta === 0 ? 'без изменений' : `${delta > 0 ? 'рост' : 'снижение'} на [разница]`;
    const values: Record<string, string> = {
      '[было]': `${rub(first.kopecks)} (${first.label})`,
      '[стало]': `${rub(last.kopecks)} (${last.label})`,
    };
    if (delta) values['[разница]'] = rub(Math.abs(delta));
    return {
      context: `Показатель: ${labels[metric]}. Изменение с [было] до [стало], ${change}. Все метки — суммы, не даты. Ответь одним предложением.`,
      values,
      rows,
      warning,
    };
  }
  if (metric === 'expenses') {
    const rows = feeKeys
      .map((key) => ({ label: fees[key], kopecks: total(items, key) }))
      .filter((row) => row.kopecks !== 0)
      .toSorted((first, second) => second.kopecks - first.kopecks);
    const top = rows[0];
    const values: Record<string, string> = {
      '[период]': scope,
      '[расходы]': rub(total(items, 'expenses')),
    };
    const biggest = top && top.kopecks > 0 ? `Крупнейшая статья — ${top.label}: [максимум].` : '';
    if (top && top.kopecks > 0) values['[максимум]'] = rub(top.kopecks);
    return {
      context: `За [период] расходы WB с корректировками: [расходы]. ${biggest}`,
      values,
      rows,
      warning,
    };
  }
  const rows =
    metric === 'summary'
      ? (['sales', 'expenses', 'payout'] as const).map((key) => ({
          label: labels[key],
          kopecks: total(items, key),
        }))
      : [];
  if (metric === 'summary')
    return {
      context:
        'Отчёт за [период]. Продажи за вычетом возвратов: [продажи]. Расходы WB: [расходы]. Начислено к выплате: [выплата].',
      values: {
        '[период]': scope,
        '[продажи]': rub(total(items, 'sales')),
        '[расходы]': rub(total(items, 'expenses')),
        '[выплата]': rub(total(items, 'payout')),
      },
      rows,
      warning,
    };
  return {
    context: `За [период] показатель «${labels[metric]}»: [сумма].`,
    values: { '[период]': scope, '[сумма]': rub(total(items, metric)) },
    rows: [{ label: scope, kopecks: total(items, metric) }],
    warning,
  };
}
