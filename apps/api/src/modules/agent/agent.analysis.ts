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
export const labels = {
  ...fees,
  sales: 'Продажи',
  payout: 'К выплате',
  expenses: 'Расходы WB',
  summary: 'К выплате',
};
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const dates = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });
export const rub = (amount: number) => money.format(amount / 100).replace('-', '−');
const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 });

export type Facts = {
  focus?: keyof typeof labels;
  context: string;
  detail?: string;
  warning: string;
  rows: Turn['rows'];
};

const message = (context: string): Facts => ({ context, rows: [], warning: '' });

export function total(batch: ReportSummaryDto[], key: keyof typeof labels) {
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

export type Period = [string, ReportSummaryDto[]];

function expenseShare(items: ReportSummaryDto[]) {
  const sales = total(items, 'sales');
  const expenses = total(items, 'expenses');
  return sales > 0 && expenses >= 0
    ? `На расходы WB приходится ${percent.format(expenses / sales)} продаж за вычетом возвратов.`
    : '';
}

const direction = (amount: number) =>
  amount > 0 ? 'рост' : amount < 0 ? 'снижение' : 'без изменений';
export const difference = (amount: number) =>
  amount ? `${direction(amount)} на ${rub(Math.abs(amount))}` : 'без изменений';

export function operationWarning(items: ReportSummaryDto[]) {
  return items.some((report) => report.unclassifiedCount)
    ? 'Есть нераспознанные операции. Проверьте их в обзоре.'
    : '';
}

export function largestStep(rows: Turn['rows']) {
  let largest = 0;
  let step = '';
  for (const [index, row] of rows.entries()) {
    const prior = rows[index - 1];
    if (!prior) continue;
    const delta = row.kopecks - prior.kopecks;
    if (Math.abs(delta) <= Math.abs(largest)) continue;
    largest = delta;
    step = `Наибольшее изменение между соседними периодами (${prior.label} → ${row.label}): ${difference(delta)}.`;
  }
  return step || 'Показатель одинаков во всех периодах.';
}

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
  let context = `${labels[target]}: ${previous ? direction(delta) : 'расчёт за выбранный период без сравнения'}.`;
  let figures = `${scope}. ${labels[target]}: ${rub(total(after, target))}.`;
  if (previous) {
    const base = total(before, target);
    const relative = base > 0 && delta ? ` (${percent.format(Math.abs(delta) / base)})` : '';
    figures += ` За ${previous[0]} было ${rub(base)}. Итог: ${difference(delta)}${relative}.`;
  }
  if (target === 'payout' || target === 'expenses' || target === 'sales') {
    if (!previous || target !== 'payout') {
      if (target !== 'sales') figures += ` Продажи: ${rub(total(after, 'sales'))}.`;
      if (target !== 'expenses') figures += ` Расходы WB: ${rub(total(after, 'expenses'))}.`;
      if (target !== 'payout') figures += ` К выплате: ${rub(total(after, 'payout'))}.`;
    }
    const share = expenseShare(after);
    if (share) figures += ` ${share}`;
  }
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
  const warning = operationWarning(batch);
  const rows = [previous, current].flatMap((group) =>
    group ? [{ label: group[0], kopecks: total(group[1], target) }] : [],
  );
  const result = (detail: string): Facts => ({
    focus: target,
    context,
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
  const drivers = feeKeys
    .filter((key) => (previous ? change(key) !== 0 : change(key) > 0))
    .toSorted((left, right) => Math.abs(change(right)) - Math.abs(change(left)));
  const category = focus ?? drivers[0];
  if (!category)
    return result(
      previous
        ? 'Суммы по статьям расходов не изменились.'
        : 'Положительных расходов в отчёте нет.',
    );
  if (!focus)
    context += previous
      ? ` Самое заметное изменение расходов: ${fees[category]} — ${direction(change(category))}.`
      : ` Самая крупная статья расходов: ${fees[category]}.`;
  const breakdown = focus
    ? ''
    : drivers
        .slice(0, 2)
        .map((key) => `${fees[key]}: ${previous ? difference(change(key)) : rub(change(key))}`)
        .join('; ');
  const evidence = await operationEvidence(category, before, after, stats);
  const detail = [breakdown && `${breakdown}.`, evidence, `Что проверить: ${checks[category]}`]
    .filter(Boolean)
    .join('\n\n');
  const salesLead =
    target === 'payout' && previous && Math.abs(change('sales')) > Math.abs(change('expenses'));
  return { ...result(detail), focus: salesLead ? 'sales' : category };
}

export function groupPeriods(reports: ReportSummaryDto[]): Period[] {
  const periods = new Map<string, ReportSummaryDto[]>();
  for (const report of reports) {
    const label = dates
      .formatRange(new Date(report.periodStart), new Date(report.periodEnd))
      .replace(/\sг\.$/u, '');
    const group = periods.get(label) ?? [];
    group.push(report);
    periods.set(label, group);
  }
  return [...periods];
}

const duration = (report: ReportSummaryDto) =>
  Date.parse(report.periodEnd) - Date.parse(report.periodStart);

export function shopBrief(reports: ReportSummaryDto[]) {
  const [latest, previous, ...older] = groupPeriods(reports);
  if (!latest) return null;
  const [label, items] = latest;
  const lines = [`К выплате: ${rub(total(items, 'payout'))}.`, expenseShare(items)];
  if (previous) {
    const change = (key: keyof typeof labels) => total(items, key) - total(previous[1], key);
    lines.push(
      `Сравнение с периодом ${previous[0]}: продажи — ${difference(change('sales'))}, расходы WB — ${difference(change('expenses'))}, выплата — ${difference(change('payout'))}.`,
    );
    if ([...items, ...previous[1]].every((report) => report.breakdown)) {
      const top = feeKeys.toSorted(
        (left, right) => Math.abs(change(right)) - Math.abs(change(left)),
      )[0];
      if (top && change(top))
        lines.push(`Самое заметное изменение расходов: ${fees[top]} — ${difference(change(top))}.`);
    }
    const baseline = [previous, ...older].slice(0, 3);
    const first = items[0];
    if (
      first &&
      baseline.length === 3 &&
      baseline.every(([, batch]) => batch.every((report) => duration(report) === duration(first)))
    ) {
      const high = Math.max(...baseline.map(([, batch]) => total(batch, 'expenses')));
      if (total(items, 'expenses') > high)
        lines.push(
          `Расходы выше максимума трёх предыдущих периодов на ${rub(total(items, 'expenses') - high)}.`,
        );
    }
  }
  if ([...items, ...(previous?.[1] ?? [])].some((report) => report.unclassifiedCount))
    lines.push('Есть нераспознанные операции. Сверьте их в обзоре.');
  return { label, text: lines.filter(Boolean).join('\n') };
}

export function selectPeriods({ period, goal }: Plan, groups: Period[]) {
  if (period === 'all' || period === 'trend') return groups;
  const start = period === 'previous' ? 1 : 0;
  const compare = period === 'compare' || goal !== 'answer';
  return groups.slice(start, start + (compare ? 2 : 1));
}

export async function analyze(
  { metric, period, goal }: Plan,
  selected: Period[],
  stats: ExpenseStats,
): Promise<Facts> {
  if (metric === 'conversation') return message('Разговорное сообщение. Не делай расчётов.');
  if (metric === 'profit')
    return message(
      'Выплата WB — не чистая прибыль. Для расчёта не хватает себестоимости, налогов и других расходов. Могу показать сумму к выплате.',
    );
  if (metric === 'unsupported')
    return message(
      'Могу сравнить периоды, разобрать расходы, продажи и возвраты по артикулам. Например: «Какие товары сильнее всего повлияли на изменение выплат?»',
    );
  if (!selected.length || (selected.length < 2 && period === 'compare'))
    return message('Для сравнения нужен ещё один отчёт за другой период.');
  if (goal !== 'answer' && (period === 'latest' || period === 'previous') && selected[0]) {
    if (
      Object.hasOwn(fees, metric) &&
      selected.some(([, items]) => items.some((item) => !item.breakdown))
    )
      return message('Нет детализации для расчёта этой статьи.');
    return review(metric, selected[0], selected[1], stats);
  }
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
  const warning = operationWarning(items);
  if (period === 'all' && goal !== 'answer')
    return review(metric, [scope, items], undefined, stats);
  if (period === 'trend' || period === 'compare') {
    const rows = selected
      .toReversed()
      .map(([label, group]) => ({ label, kopecks: total(group, metric) }));
    const first = rows[0];
    const current = selected[0];
    if (!first || !current) return message('Нет отчётов за выбранный период.');
    if (rows.length === 1)
      return {
        context: `Есть только один период: ${first.label}. ${labels[metric]}: ${rub(first.kopecks)}. Динамику оценить нельзя.`,
        rows,
        warning,
      };
    const result = await review(metric, current, selected.at(-1), stats);
    if (rows.length > 2) {
      const varied = rows.some((row) => row.kopecks !== first.kopecks);
      result.context += varied
        ? ' Сравнение относится к началу и концу ряда. Между ними показатель менялся.'
        : ' Показатель одинаков во всех периодах.';
      result.detail += `\n\n${largestStep(rows)}`;
    }
    return { ...result, rows, warning };
  }
  if (metric === 'expenses' || metric === 'summary') {
    const categories = items.every((item) => item.breakdown)
      ? feeKeys
          .filter((key) => total(items, key) !== 0)
          .toSorted((left, right) => total(items, right) - total(items, left))
      : [];
    const top = categories[0];
    const details = [expenseShare(items)];
    if (top && total(items, top) > 0) {
      details.push(
        `Крупнейшая статья — ${fees[top]}: ${rub(total(items, top))}.`,
        `Что проверить: ${checks[top]}`,
      );
    }
    const keys = metric === 'summary' ? (['sales', 'expenses', 'payout'] as const) : categories;
    const expenses = rub(total(items, 'expenses'));
    return {
      context:
        metric === 'summary'
          ? `Отчёт за ${scope}. Продажи за вычетом возвратов: ${rub(total(items, 'sales'))}. Расходы WB: ${expenses}. Начислено к выплате: ${rub(total(items, 'payout'))}.`
          : `За ${scope} расходы WB с корректировками: ${expenses}.`,
      detail: details.filter(Boolean).join('\n\n'),
      rows: keys.map((key) => ({ label: labels[key], kopecks: total(items, key) })),
      warning,
    };
  }
  const kopecks = total(items, metric);
  return {
    context: `${labels[metric]} за ${scope}: ${rub(kopecks)}.`,
    rows: [{ label: scope, kopecks }],
    warning,
  };
}
