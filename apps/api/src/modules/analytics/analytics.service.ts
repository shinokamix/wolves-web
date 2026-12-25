import { netResult, type TaxSettings } from './tax.js';
import { z } from 'zod';
import { HttpError } from '../../core/http.js';
import type { WbClient, Period } from '../wb/index.js';
import { operation } from './analytics.calculation.js';
import {
  ExpenseCategorySchema,
  type ExpenseCategory,
  type Metric,
  type metricsQuery,
  type operationsQuery,
  type periodSchema,
  type productSchema,
} from './analytics.schema.js';

type Query = z.infer<typeof metricsQuery>;
type Selection = Pick<Query, 'period' | 'from' | 'to'>;
type Amounts = Partial<Record<Metric, number>>;
type Row = {
  label: string;
  current: Amounts;
  previous?: Amounts;
  delta?: Amounts;
  changePercent?: Amounts;
};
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
    if (row.previous && row.delta) {
      row.changePercent = {};
      for (const key of requested) {
        const base = row.previous[key];
        const delta = row.delta[key];
        if (base !== undefined && base > 0 && delta !== undefined)
          row.changePercent[key] = Number(((delta * 100) / base).toFixed(2));
      }
    }
  }
  return { rows: visible, totalRows: matched.length, offset };
}

const day = 86400000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
const shift = (date: string, days: number) => iso(Date.parse(date) + day * days);
export const today = () => iso(Date.now() + 3 * 3600000);

export function dates({ period, from, to }: Selection): Period {
  if (period === 'range') {
    if (!from || !to || from > to || Date.parse(to) - Date.parse(from) >= 180 * day)
      throw new HttpError(400, 'Укажите от 1 до 180 дней включительно.');
    if (to >= today()) throw new HttpError(400, 'Выберите только завершённые дни по Москве.');
    return { from, to };
  }
  const now = today();
  if (period === 'latest' || period === 'previous') {
    const end = shift(now, -((new Date(now).getUTCDay() || 7) + (period === 'previous' ? 7 : 0)));
    return { from: shift(end, -6), to: end };
  }
  return { from: shift(now, period === 'all' ? -180 : -parseInt(period, 10)), to: shift(now, -1) };
}

function preceding({ from, to }: Period) {
  return { from: shift(from, -1 - (Date.parse(to) - Date.parse(from)) / day), to: shift(from, -1) };
}

type Operation = ReturnType<typeof operation>;
type Costs = ReadonlyMap<string, number>;
export type Accounting = { settings: TaxSettings; costs: Costs };
function totals(rows: Operation[], orders: number | null, costs?: Costs, settings?: TaxSettings) {
  let cost: number | null = costs ? 0 : null;
  let sales = 0,
    payout = 0,
    returns = 0,
    unclassifiedCount = 0;
  for (const { amounts, article, quantity } of rows) {
    if (cost !== null && quantity) {
      const unitCost = article ? costs?.get(article) : undefined;
      cost = unitCost === undefined ? null : cost + unitCost * quantity;
    }
    sales += amounts.sales;
    payout += amounts.payout;
    returns += amounts.returns;
    if (amounts.unclassified) unclassifiedCount++;
  }
  const withheld = sales - payout;
  return {
    sales,
    payout,
    ...(settings
      ? netResult(sales, payout, cost, settings)
      : { profit: cost === null ? null : payout - cost }),
    withheld,
    returns,
    orders,
    unclassifiedCount,
  };
}
function summary(
  range: Period,
  rows: Operation[],
  orders?: Record<string, number>,
  costs?: Costs,
  settings?: TaxSettings,
) {
  const daily = new Map<string, Operation[]>();
  for (let date = range.from; date <= range.to; date = shift(date, 1)) daily.set(date, []);
  for (const row of rows) daily.get(row.date)?.push(row);
  return {
    start: range.from,
    end: range.to,
    totals: totals(
      rows,
      orders ? Object.values(orders).reduce((sum, count) => sum + count, 0) : null,
      costs,
      settings,
    ),
    trend: Array.from(daily, ([date, items]) => ({
      start: date,
      end: date,
      totals: totals(items, orders ? (orders[date] ?? 0) : null, costs, settings),
    })),
  };
}

export function createAnalytics(wb: WbClient, accounting?: Accounting) {
  async function load(range: Period) {
    const rows = await wb.getFinancialOperations(range);
    return rows.map(operation).filter((row) => row.date >= range.from && row.date <= range.to);
  }
  async function periods(range: Period, compare: boolean) {
    const previous = compare ? preceding(range) : null;
    const rows = await load({ from: previous?.from ?? range.from, to: range.to });
    const current = rows.filter((row) => row.date >= range.from);
    const before = rows.filter((row) => row.date < range.from);
    return { current, before, previous: current.length && before.length ? previous : null };
  }
  async function overview(
    period: z.infer<typeof periodSchema>,
    costs: Costs | undefined = accounting?.costs,
  ) {
    const range = dates({ period });
    const [current, orders] = await Promise.all([load(range), wb.getOrders?.(range)]);
    const expenses = {
      commission: 0,
      logistics: 0,
      storage: 0,
      acceptance: 0,
      penalties: 0,
      deductions: 0,
      adjustments: 0,
      unclassified: 0,
    };
    const salesByArticle = new Map<string, number>();
    const articles = new Set<string>();
    let missingArticle = false;
    for (const { article, amounts, quantity } of current) {
      if (costs && quantity) {
        if (article) articles.add(article);
        else missingArticle = true;
      }
      if (article && amounts.sales)
        salesByArticle.set(article, (salesByArticle.get(article) ?? 0) + amounts.sales);
      for (const key of ExpenseCategorySchema.options) expenses[key] += amounts[key];
    }
    const topProducts = Array.from(salesByArticle, ([article, sales]) => ({ article, sales }))
      .filter((item) => item.sales > 0)
      .toSorted(
        (left, right) =>
          right.sales - left.sales || left.article.localeCompare(right.article, 'ru'),
      )
      .slice(0, 4);
    return {
      current: summary(range, current, orders?.byDate, costs, accounting?.settings),
      costCoverage: costs
        ? {
            total: articles.size,
            filled: [...articles].filter((article) => costs.has(article)).length,
            missingArticle,
          }
        : null,
      topProducts,
      expenses,
      updatedAt: new Date().toISOString(),
      hasData: current.length > 0,
    };
  }
  async function details(
    period: z.infer<typeof periodSchema>,
    category: ExpenseCategory,
    offset: number,
  ) {
    const rows = (await load(dates({ period })))
      .filter((row) => row.amounts[category])
      .toReversed();
    const pageSize = 100;
    return {
      pageSize,
      total: rows.length,
      totalKopecks: rows.reduce((sum, row) => sum + row.amounts[category], 0),
      operations: rows
        .slice(offset, offset + pageSize)
        .map(({ amounts, ...row }) => ({ ...row, amount: amounts[category] })),
    };
  }
  async function query(q: Query) {
    const current = dates(q);
    const compare =
      q.compareWith ||
      (q.orderField && q.orderField !== 'current') ||
      q.filters?.some((f) => f.field !== 'current');
    if (compare && q.groupBy === 'period')
      throw new HttpError(400, 'Для сравнения выберите магазин, артикул или операцию.');
    const selection = await periods(current, Boolean(compare));
    const { previous } = selection;
    const rows = previous ? selection.before.concat(selection.current) : selection.current;
    const keys = [
      ...new Set([
        ...q.metrics,
        ...(q.orderBy ? [q.orderBy] : []),
        ...(q.filters ?? []).map((f) => f.metric),
      ]),
    ];
    const groups = new Map<string, Row>();
    const warnings: string[] = [];
    if (compare && !previous) warnings.push('Недостаточно данных для сравнения периодов.');
    if (rows.some((row) => row.amounts.unclassified))
      warnings.push('Нераспознанные начисления не включены в выплату.');
    if ((q.groupBy === 'article' || q.articles?.length) && rows.some((row) => !row.article))
      warnings.push(
        'Операции без артикула исключены. Итоги по товарам могут отличаться от итогов магазина.',
      );
    for (const row of rows) {
      if (q.articles?.length && (!row.article || !q.articles.includes(row.article))) continue;
      const before = row.date < current.from;
      const label = {
        article: row.article,
        operation: row.operation,
        period: row.date,
        shop: 'Магазин',
      }[q.groupBy];
      if (!label) continue;
      let group = groups.get(label);
      if (!group) {
        group = { label, current: {}, previous: previous ? {} : undefined };
        groups.set(label, group);
      }
      const target = before && group.previous ? group.previous : group.current;
      for (const key of keys) target[key] = (target[key] ?? 0) + row.amounts[key];
    }
    return { current, previous, warnings, ...selectRows([...groups.values()], keys, q) };
  }
  async function operations(q: z.infer<typeof operationsQuery>) {
    const range = dates(q);
    const rows = (await load(range))
      .filter(
        (row) =>
          (!q.article || row.article === q.article) &&
          (!q.operation || row.operation === q.operation) &&
          (!q.metric || row.amounts[q.metric]),
      )
      .toReversed();
    const offset = q.offset ?? 0;
    return {
      range,
      total: rows.length,
      offset,
      rows: rows.slice(offset, offset + (q.limit ?? 10)),
    };
  }
  async function products(period: z.infer<typeof periodSchema>) {
    const range = dates({ period });
    const groups = new Map<string, z.infer<typeof productSchema>>();
    const sold = new Set<string>();
    for (const { article, quantity, amounts } of await load(range)) {
      if (!article) continue;
      const row = groups.get(article) ?? { article, quantity: 0, sales: 0, expenses: 0, payout: 0 };
      if (accounting && quantity) sold.add(article);
      row.quantity += quantity;
      row.sales += amounts.sales;
      row.expenses += amounts.expenses;
      row.payout += amounts.payout;
      groups.set(article, row);
    }
    if (accounting)
      for (const row of groups.values()) {
        const unitCost = accounting.costs.get(row.article);
        const cost =
          unitCost === undefined && sold.has(row.article) ? null : (unitCost ?? 0) * row.quantity;
        Object.assign(row, netResult(row.sales, row.payout, cost, accounting.settings));
      }
    return { ...range, rows: [...groups.values()] };
  }
  return { overview, details, query, operations, products };
}
