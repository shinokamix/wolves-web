import { and, count, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { AppDb } from '../../core/db.js';
import { ExpenseCategorySchema, type ReportSummaryDto } from './reports.schema.js';
import { listShopReports } from './reports.service.js';
import { reportOperations, reports } from './reports.tables.js';

export const metric = z.enum([
  'sales',
  'payout',
  'expenses',
  'returns',
  ...ExpenseCategorySchema.options,
]);
export type Metric = z.infer<typeof metric>;
const date = z.string().refine((value) => z.iso.date().safeParse(value).success);
const period = {
  period: z
    .enum(['latest', 'previous', 'all', 'range'])
    .describe(
      'Основной период: latest — последний отчёт, previous — предпоследний, all — все, range — целиком в диапазоне.',
    ),
  from: date.optional().describe('Начало периода YYYY-MM-DD для range.'),
  to: date.optional().describe('Конец периода YYYY-MM-DD для range.'),
};
const valueField = z.enum(['current', 'previous', 'delta']);
export const metricsQuery = z.object({
  metrics: z
    .array(metric)
    .min(1)
    .max(12)
    .describe(
      'Продажи за вычетом возвратов, начисление WB, расходы, возвраты со сторно продаж или статьи расходов.',
    ),
  ...period,
  groupBy: z
    .enum(['shop', 'period', 'article', 'operation'])
    .describe('Итог, динамика по отчётным периодам, артикулы или виды операций.'),
  compareWith: z
    .enum(['previous'])
    .optional()
    .describe('Только для сравнения с предыдущим периодом такой же длины.'),
  articles: z
    .array(z.string().trim().min(1).max(200))
    .max(30)
    .optional()
    .describe(
      'Если указаны коды товаров, передай их дословно. Без фильтра учитывается весь магазин.',
    ),
  filters: z
    .array(
      z.object({
        metric,
        field: valueField,
        op: z.enum(['gt', 'lt', 'eq']),
        value: z.number().min(-1e13).max(1e13).multipleOf(0.01),
      }),
    )
    .max(8)
    .optional()
    .describe(
      'Все условия одновременно. Значение в рублях. Рост: delta gt 0, падение: delta lt 0.',
    ),
  orderBy: metric
    .optional()
    .describe(
      'Метрика сортировки. По умолчанию для товаров и операций используется первая метрика.',
    ),
  orderField: z
    .enum([...valueField.options, 'absoluteDelta'])
    .optional()
    .describe(
      'absoluteDelta — наибольший вклад в изменение по модулю. delta — подписанное изменение.',
    ),
  direction: z.enum(['asc', 'desc']).optional(),
  limit: z.int().min(1).max(30).optional(),
  offset: z
    .int()
    .min(0)
    .optional()
    .describe('Сколько строк пропустить. Для динамики отсчёт от последнего периода.'),
});
export const operationsQuery = z.object({
  ...period,
  article: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .optional()
    .describe('Точный артикул из запроса, включая регистр. Если не передан, вернутся все товары.'),
  metric: metric
    .optional()
    .describe('Показать только операции с ненулевой суммой по этому показателю.'),
  operation: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .optional()
    .describe('Точное название операции из отчёта. Для статьи расходов используй metric.'),
  limit: z.int().min(1).max(20).optional(),
  offset: z.int().min(0).optional(),
});

type Query = z.infer<typeof metricsQuery>;
type Selection = Pick<Query, 'period' | 'from' | 'to'>;
type Report = ReportSummaryDto;
type Amounts = Partial<Record<Metric, number>>;
type Row = { label: string; current: Amounts; previous?: Amounts; delta?: Amounts };
type Source = Pick<Report, 'id' | 'externalReportId' | 'periodStart' | 'periodEnd'>;
export type AnalyticsResult = {
  sources: Source[];
  groupBy: Query['groupBy'] | 'sourceRow';
  warnings: string[];
  rows: Row[];
  totalRows: number;
  offset: number;
  previousSources?: Source[];
  filters?: Query['filters'];
};
const periodLabel = (r: Report) => r.periodStart + ' — ' + r.periodEnd;
const source = ({ id, externalReportId, periodStart, periodEnd }: Report): Source => ({
  id,
  externalReportId,
  periodStart,
  periodEnd,
});
const day = 86400000;
function select(items: Report[], q: Selection, compare = false) {
  const { from = '', to = '' } = q;
  if (q.period !== 'range' && (from || to)) return 'Для дат from и to выберите period=range.';
  const periods = [...new Set(items.map(periodLabel))];
  const label = periods[q.period === 'previous' ? 1 : 0];
  if (q.period === 'range' && (!from || !to || from > to))
    return 'Укажите начало и конец диапазона в формате YYYY-MM-DD.';
  const current = items.filter(
    (r) =>
      q.period === 'all' ||
      (q.period === 'range'
        ? r.periodStart >= from && r.periodEnd <= to
        : periodLabel(r) === label),
  );
  const first = current[0];
  if (!first) return 'Нет полных отчётов за запрошенный период.';
  const previous: Report[] = [];
  if (compare) {
    if (q.period === 'all') return 'Для сравнения выберите конкретный период.';
    const start = Date.parse(q.period === 'range' ? from : first.periodStart);
    const end = Date.parse(q.period === 'range' ? to : first.periodEnd);
    const before = start - (end - start + day);
    previous.push(
      ...items.filter(
        (r) => Date.parse(r.periodStart) >= before && Date.parse(r.periodEnd) < start,
      ),
    );
    if (!covers(current, start, end) || !covers(previous, before, start - day))
      return 'Для сравнения нужны два последовательных периода одинаковой длины без пропусков и пересечений.';
  }
  const selected = [...current, ...previous];
  const warnings: string[] = [];
  if (selected.some((r) => r.unclassifiedCount))
    warnings.push('Есть нераспознанные операции. Они не меняют начисление.');
  if (q.period === 'range' && !covers(current, Date.parse(from), Date.parse(to)))
    warnings.push(
      'В диапазон вошли только целые отчёты. Покрытие неполное или периоды пересекаются.',
    );
  return { current, previous, selected, warnings };
}
function covers(items: Report[], start: number, end: number) {
  let next = start;
  const seen = new Set<string>();
  for (const r of items.toReversed()) {
    if (seen.has(periodLabel(r))) continue;
    if (Date.parse(r.periodStart) !== next) return false;
    seen.add(periodLabel(r));
    next = Date.parse(r.periodEnd) + day;
  }
  return next === end + day && seen.size > 0;
}

const data = reportOperations.data;
const article = sql<string | null>`nullif(trim(${data}->>'article'),'')`;
const operation = sql<string>`${data}->>'operation'`;
const sales = sql`(${data}->>'salesKopecks')::bigint`;
const payout = sql`(${data}->>'payoutKopecks')::bigint`;
function amount(key: Metric) {
  if (key === 'sales') return sales;
  if (key === 'payout') return payout;
  if (key === 'expenses') return sql`${sales}-${payout}`;
  if (key === 'returns') return sql`greatest(-${sales},0)`;
  return sql`(${data}->'breakdown'->>${key})::bigint`;
}
function totals(r: Report): Amounts {
  return {
    ...r.breakdown,
    sales: r.salesKopecks,
    payout: r.payoutKopecks,
    expenses: r.salesKopecks - r.payoutKopecks,
  };
}
function add(sum: Amounts, values: Amounts, keys: Metric[]) {
  for (const key of keys) sum[key] = (sum[key] ?? 0) + (values[key] ?? 0);
}

function selectRows(rows: Row[], keys: Metric[], q: Query) {
  const filters = (q.filters ?? []).map((f) => ({ ...f, kopecks: Math.round(f.value * 100) }));
  const orderField = q.orderField === 'absoluteDelta' ? 'delta' : (q.orderField ?? 'current');
  for (const row of rows) {
    for (const key of keys) {
      row.current[key] ??= 0;
      if (row.previous) {
        row.previous[key] ??= 0;
        row.delta ??= {};
        row.delta[key] = row.current[key] - row.previous[key];
      }
    }
  }
  const matched = rows.filter((row) =>
    filters.every((f) => {
      const value = row[f.field]?.[f.metric];
      if (value === undefined) return false;
      return f.op === 'gt'
        ? value > f.kopecks
        : f.op === 'lt'
          ? value < f.kopecks
          : value === f.kopecks;
    }),
  );
  const order =
    q.orderBy ??
    (q.groupBy === 'article' || q.groupBy === 'operation' || q.direction || q.orderField
      ? q.metrics[0]
      : undefined);
  function sortValue(row: Row) {
    const value = order ? (row[orderField]?.[order] ?? 0) : 0;
    return q.orderField === 'absoluteDelta' ? Math.abs(value) : value;
  }
  matched.sort((a, b) => {
    const diff = sortValue(a) - sortValue(b);
    return diff * (q.direction === 'asc' ? 1 : -1) || a.label.localeCompare(b.label, 'ru');
  });

  const offset = q.offset ?? 0;
  const limit = q.limit ?? (q.groupBy === 'period' ? 30 : 10);
  const chronological = q.groupBy === 'period' && !order;
  if (chronological) matched.reverse();
  const visible = matched.slice(offset, offset + limit);
  if (chronological) visible.reverse();
  const requested = new Set(q.metrics);
  for (const row of visible) {
    for (const key of keys) {
      if (requested.has(key)) continue;
      delete row.current[key];
      delete row.previous?.[key];
      delete row.delta?.[key];
    }
  }
  return { rows: visible, totalRows: matched.length, offset };
}

export function createAnalytics(db: AppDb, shopId: string) {
  let snapshot: Promise<Report[]> | undefined;
  const list = () => (snapshot ??= listShopReports(db, shopId));
  const scoped = (items: Report[]) =>
    and(
      eq(reports.shopId, shopId),
      eq(reports.marketplace, 'wb'),
      inArray(
        reports.id,
        items.map((r) => r.id),
      ),
    );
  async function overview() {
    const items = await list();
    const [stats] = await db
      .select({
        products: sql<number>`count(distinct ${article})`.mapWith(Number),
        entries: count(),
      })
      .from(reportOperations)
      .innerJoin(reports, eq(reports.id, reportOperations.reportId))
      .where(scoped(items));
    return {
      periods: [...new Set(items.map(periodLabel))],
      products: stats?.products ?? 0,
      completeOperations: stats?.entries === items.reduce((sum, r) => sum + r.lineCount, 0),
      missingBreakdown: items.filter((r) => !r.breakdown).length,
      unclassified: items.reduce((n, r) => n + r.unclassifiedCount, 0),
      hasCostPrice: false,
    };
  }

  async function query(q: Query): Promise<AnalyticsResult | string> {
    const filters = q.filters ?? [];
    const orderField = q.orderField ?? 'current';
    const compare =
      Boolean(q.compareWith) ||
      orderField !== 'current' ||
      filters.some((f) => f.field !== 'current');
    if (compare && q.groupBy === 'period')
      return 'Для динамики выберите группировку по периодам без сравнения и фильтров по изменению.';
    const selection = select(await list(), q, compare);
    if (typeof selection === 'string') return selection;
    const { current, previous, selected, warnings } = selection;
    const keys = [
      ...new Set([
        ...q.metrics,
        ...filters.map((f) => f.metric),
        ...(q.orderBy ? [q.orderBy] : []),
      ]),
    ];
    if (
      keys.some((k) => !['sales', 'payout', 'expenses', 'returns'].includes(k)) &&
      selected.some((r) => !r.breakdown)
    )
      return 'В отчётах нет полной детализации расходов.';
    const previousIds = new Set(previous.map((r) => r.id));
    const groups = new Map<string | null, Row>();
    function collect(r: Report, key: string | null, values: Amounts) {
      const label =
        q.groupBy === 'period'
          ? periodLabel(r)
          : q.groupBy === 'shop'
            ? q.articles?.join(', ') || 'Магазин'
            : key;
      const row: Row = groups.get(label) ?? {
        label: label ?? 'Без артикула',
        current: {},
        previous: compare ? {} : undefined,
      };
      add(previousIds.has(r.id) && row.previous ? row.previous : row.current, values, keys);
      groups.set(label, row);
    }
    if (
      !q.articles?.length &&
      !keys.includes('returns') &&
      (q.groupBy === 'shop' || q.groupBy === 'period')
    ) {
      for (const r of selected) collect(r, null, totals(r));
    } else {
      const fields = [...new Set<Metric>([...keys, 'sales', 'payout'])];
      const byArticle = q.groupBy === 'article' || Boolean(q.articles?.length);
      const byOperation = q.groupBy === 'operation';
      const parts = await db
        .select({
          reportId: reportOperations.reportId,
          article: byArticle ? article : sql<null>`null`,
          operation: byOperation ? operation : sql<null>`null`,
          entries: count(),
          amounts: sql<Amounts>`jsonb_build_object(${sql.join(
            fields.map((k) => sql`${k}::text, sum(${amount(k)})`),
            sql`, `,
          )})`,
        })
        .from(reportOperations)
        .innerJoin(reports, eq(reports.id, reportOperations.reportId))
        .where(scoped(selected))
        .groupBy(
          reportOperations.reportId,
          ...(byArticle ? [article] : []),
          ...(byOperation ? [operation] : []),
        );
      const checks = new Map<string, { report: Report; count: number; values: Amounts }>(
        selected.map((r) => [r.id, { report: r, count: 0, values: {} }]),
      );
      for (const part of parts) {
        const check = checks.get(part.reportId);
        if (!check) continue;
        check.count += part.entries;
        add(check.values, part.amounts, fields);
        if (!q.articles?.length || (part.article && q.articles.includes(part.article)))
          collect(check.report, byOperation ? part.operation : part.article, part.amounts);
      }
      for (const { report, count: entryCount, values } of checks.values()) {
        const expected = totals(report);
        if (
          entryCount !== report.lineCount ||
          fields.some((k) => k !== 'returns' && values[k] !== expected[k])
        )
          return 'Детализация не сходится с отчётом. Загрузите полный отчёт для разбора операций.';
      }
    }
    if (q.groupBy === 'article' && groups.delete(null))
      warnings.push('Операции без артикула исключены из разбивки по товарам.');
    const page = selectRows([...groups.values()], keys, q);
    if (!page.rows.length && page.offset) return 'Страница пуста. Уменьшите offset.';
    return {
      sources: current.map(source),
      groupBy: q.groupBy,
      previousSources: previous.map(source),
      warnings,
      filters: q.filters,
      ...page,
    };
  }

  async function operations(q: z.infer<typeof operationsQuery>): Promise<AnalyticsResult | string> {
    const selection = select(await list(), q);
    if (typeof selection === 'string') return selection;
    const { current, warnings } = selection;
    const counts = await db
      .select({ id: reportOperations.reportId, entries: count() })
      .from(reportOperations)
      .innerJoin(reports, eq(reports.id, reportOperations.reportId))
      .where(scoped(current))
      .groupBy(reportOperations.reportId);
    const entries = new Map(counts.map((r) => [r.id, r.entries]));
    if (current.some((r) => (entries.get(r.id) ?? 0) !== r.lineCount))
      return 'Операции загружены не полностью. Загрузите полный отчёт для разбора строк.';
    const offset = q.offset ?? 0;
    const where = and(
      scoped(current),
      q.article ? eq(article, q.article) : undefined,
      q.operation ? eq(operation, q.operation) : undefined,
      q.metric ? sql`${amount(q.metric)}<>0` : undefined,
    );
    const results = await db
      .select({
        external: reports.externalReportId,
        data,
        total: sql<number>`count(*) over()`.mapWith(Number),
      })
      .from(reportOperations)
      .innerJoin(reports, eq(reports.id, reportOperations.reportId))
      .where(where)
      .orderBy(desc(reports.periodEnd), reports.id, reportOperations.sourceRow)
      .limit(q.limit ?? 10)
      .offset(offset);
    if (!results.length && offset) return 'Страница пуста. Уменьшите offset.';
    return {
      sources: current.map(source),
      groupBy: 'sourceRow',
      warnings,
      totalRows: results[0]?.total ?? 0,
      offset,
      rows: results.map(({ external, data: r }) => {
        const amounts: Amounts = {
          sales: r.salesKopecks,
          payout: r.payoutKopecks,
          expenses: r.salesKopecks - r.payoutKopecks,
          returns: Math.max(-r.salesKopecks, 0),
          ...r.breakdown,
        };
        return {
          label: [`Отчёт ${external}, строка ${r.sourceRow}`, r.occurredOn, r.operation, r.article]
            .filter(Boolean)
            .join(' · '),
          current: q.metric
            ? { [q.metric]: amounts[q.metric] }
            : Object.fromEntries(Object.entries(amounts).filter(([, v]) => v !== 0)),
        };
      }),
    };
  }
  return { overview, query, operations };
}
