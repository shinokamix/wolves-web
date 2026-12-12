import type { groupArticleOperations } from '../reports/index.js';
import { difference, labels, largestStep, rub, total, type Period } from './agent.analysis.js';
import type { Plan, Turn } from './agent.schema.js';

export type ArticleStats = (
  ids: string[],
  metric: Exclude<keyof typeof labels, 'summary'>,
) => ReturnType<typeof groupArticleOperations>;

type Findings = {
  text: string;
  rows: Turn['rows'];
};

const unavailable = (text: string): Findings => ({ text, rows: [] });

export async function inspectArticles(
  plan: Plan,
  periods: Period[],
  load: ArticleStats,
): Promise<Findings> {
  const target = plan.focus ?? plan.metric;
  if (target === 'conversation' || target === 'profit' || target === 'unsupported')
    return unavailable('Уточните показатель для разбора по товарам.');
  const metric = target === 'summary' ? 'payout' : target;
  const returns = plan.view === 'returns';
  const title = returns ? 'Возвраты и сторно продаж' : labels[metric];
  if (plan.period === 'compare' && periods.length < 2)
    return unavailable('Для сравнения нужен ещё один отчёт за другой период.');
  if (plan.view === 'article' && !plan.article)
    return unavailable('Укажите точный артикул из отчёта WB.');
  const reports = periods.flatMap(([, batch]) => batch);
  if (
    metric !== 'sales' &&
    metric !== 'payout' &&
    metric !== 'expenses' &&
    reports.some((report) => !report.breakdown)
  )
    return unavailable('Нет детализации для расчёта этой статьи.');
  const current: Period | undefined =
    plan.period === 'all' ? ['все загруженные периоды', reports] : periods[0];
  if (!current) return unavailable('Нет данных за выбранный период.');
  const previous = plan.period !== 'all' && periods.length > 1 ? periods.at(-1) : undefined;
  const entries = await load(
    reports.map((report) => report.id),
    metric,
  );
  const byReport = new Map<string, { count: number; sum: number; entries: typeof entries }>();
  for (const entry of entries) {
    const report = byReport.get(entry.reportId) ?? { count: 0, sum: 0, entries: [] };
    report.count += entry.entries;
    report.sum += entry.kopecks;
    report.entries.push(entry);
    byReport.set(entry.reportId, report);
  }
  if (
    reports.some((report) => {
      const check = byReport.get(report.id);
      return !check || check.count !== report.lineCount || check.sum !== total([report], metric);
    })
  )
    return unavailable(
      'Не удалось сверить операции с итогами отчётов. Для разбора по товарам загрузите полную детализацию.',
    );

  if (plan.period === 'trend') {
    const name = plan.view === 'article' ? plan.article : undefined;
    const lines = [name ? `${title} · «${name}»` : `${title} по артикулам`];
    const rows: Turn['rows'] = [];
    let found = false;
    for (const [label, batch] of periods.toReversed()) {
      const amounts = new Map<string | null, number>();
      let kopecks = 0;
      for (const report of batch) {
        for (const entry of byReport.get(report.id)?.entries ?? []) {
          if (name && entry.article !== name) continue;
          found = true;
          const amount = returns ? entry.reversals : entry.kopecks;
          kopecks += amount;
          amounts.set(entry.article, (amounts.get(entry.article) ?? 0) + amount);
        }
      }
      rows.push({ label, kopecks });
      const top = name
        ? []
        : [...amounts]
            .filter(([, amount]) => amount)
            .toSorted((left, right) => Math.abs(right[1]) - Math.abs(left[1]))
            .slice(0, 3)
            .map(([article, amount]) => `${article ?? 'Без артикула'}: ${rub(amount)}`);
      lines.push(
        `${label}: ${rub(kopecks)}${top.length ? `\n  Крупнейшие суммы: ${top.join('; ')}` : ''}`,
      );
    }
    if (name && !found)
      return unavailable(
        'Не нашёл артикул в выбранных отчётах. Укажите его точно, как в файле WB.',
      );
    lines.push(
      rows.length > 1 ? largestStep(rows) : 'Есть только один период. Динамику оценить нельзя.',
    );
    return { text: lines.join('\n\n'), rows };
  }

  const priorIds = new Set(previous?.[1].map((report) => report.id));
  const products = new Map<string | null, { before: number; after: number }>();
  const reversals = { before: 0, after: 0 };
  for (const entry of entries) {
    const item = products.get(entry.article) ?? { before: 0, after: 0 };
    const side = priorIds.has(entry.reportId) ? 'before' : 'after';
    item[side] += returns ? entry.reversals : entry.kopecks;
    reversals[side] += entry.reversals;
    products.set(entry.article, item);
  }
  const scope = previous ? `${previous[0]} → ${current[0]}` : current[0];
  const format = (before: number, after: number) =>
    previous ? `${rub(before)} → ${rub(after)} (${difference(after - before)})` : rub(after);
  const lines = [`${title} по артикулам · ${scope}`];
  if (plan.view === 'article') {
    const name = plan.article;
    const item = name ? products.get(name) : undefined;
    if (!name || !item)
      return unavailable(
        'Не нашёл артикул в выбранных отчётах. Укажите его точно, как в файле WB.',
      );
    const { before, after } = item;
    lines.push(`«${name}»: ${format(before, after)}.`);
    return {
      text: lines.join('\n\n'),
      rows: [
        ...(previous ? [{ label: previous[0], kopecks: before }] : []),
        { label: current[0], kopecks: after },
      ],
    };
  }
  const before = previous ? total(previous[1], metric) : 0;
  const after = total(current[1], metric);
  if (plan.view !== 'overview')
    lines.push(
      `Всего: ${returns ? format(reversals.before, reversals.after) : format(before, after)}.`,
    );
  if (metric === 'sales' && !returns) {
    lines.push(
      `Продажи и сторно возвратов: ${format(before + reversals.before, after + reversals.after)}.\nВозвраты и сторно продаж: ${format(reversals.before, reversals.after)}.`,
    );
  }
  const ranked = [...products]
    .flatMap(([name, item]) => {
      const change = item.after - item.before;
      return name && change ? [{ name, ...item, change }] : [];
    })
    .toSorted(
      (left, right) =>
        Math.abs(right.change) - Math.abs(left.change) || left.name.localeCompare(right.name),
    )
    .slice(0, 3);
  if (ranked.length) {
    lines.push(
      [
        previous ? 'Наибольшие изменения по модулю:' : 'Крупнейшие суммы по модулю:',
        ...ranked.map((item) => `• ${item.name}: ${format(item.before, item.after)}`),
      ].join('\n'),
    );
  } else
    lines.push(
      previous
        ? 'По известным артикулам изменений нет.'
        : 'Нет ненулевых сумм с указанным артикулом.',
    );
  const unknown = products.get(null);
  if (unknown && (unknown.after || unknown.before))
    lines.push(
      `Без артикула: ${format(unknown.before, unknown.after)}. Эти суммы не распределены между товарами.`,
    );
  return {
    text: lines.join('\n\n'),
    rows: ranked.map((item) => ({
      label: `${previous ? 'Изменение · ' : ''}${item.name}`,
      kopecks: item.change,
    })),
  };
}
