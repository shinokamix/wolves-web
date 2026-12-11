import { formatDateRange } from '@/shared/lib/format';
import type { ReportSummary, ExpenseCategory } from '../api/use-reports';

export type { ExpenseCategory } from '../api/use-reports';
export type ReportTotals = ReturnType<typeof summarize>;
type PeriodGroup = { key: string; start: string; end: string; reports: ReportSummary[] };
export type ReportPeriod = PeriodGroup & { totals: ReportTotals };
export const expenseCategories = [
  { category: 'commission', label: 'Комиссия и эквайринг' },
  { category: 'logistics', label: 'Логистика' },
  { category: 'storage', label: 'Хранение' },
  { category: 'acceptance', label: 'Приёмка' },
  { category: 'penalties', label: 'Штрафы' },
  { category: 'deductions', label: 'Прочие удержания' },
  { category: 'adjustments', label: 'Доплаты и компенсации' },
  { category: 'unclassified', label: 'Нераспознанные начисления' },
] satisfies { category: ExpenseCategory; label: string }[];

export function summarize(reports: ReportSummary[]) {
  let sales = 0;
  let payout = 0;
  let missingReports = 0;
  let unclassifiedCount = 0;
  for (const report of reports) {
    sales += report.salesKopecks;
    payout += report.payoutKopecks;
    unclassifiedCount += report.unclassifiedCount;
    if (!report.breakdown) missingReports += 1;
  }
  return {
    sales,
    payout,
    withheld: sales - payout,
    rate: sales > 0 ? ((sales - payout) / sales) * 100 : null,
    missingReports,
    unclassifiedCount,
  };
}

function groupPeriods(reports: ReportSummary[]) {
  const groups = new Map<string, PeriodGroup>();
  for (const report of reports) {
    const key = `${report.periodStart}/${report.periodEnd}`;
    const group = groups.get(key) ?? {
      key,
      start: report.periodStart,
      end: report.periodEnd,
      reports: [],
    };
    group.reports.push(report);
    groups.set(key, group);
  }
  const periods = [...groups.values()];
  periods.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  return periods.map((period) => ({ ...period, totals: summarize(period.reports) }));
}

const day = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86400000;
export function isNextPeriod(before: ReportPeriod, after: ReportPeriod) {
  return day(after.start) === day(before.end) + 1;
}

function rangeLabel(periods: ReportPeriod[]) {
  const first = periods.at(0);
  const last = periods.at(-1);
  return first && last ? formatDateRange(first.start, last.end) : '';
}

function comparablePeriods(current: ReportPeriod[], previous: ReportPeriod[]) {
  if (!current.length || current.length !== previous.length) return false;
  const continuous = [...previous, ...current].every((period, index, periods) => {
    const before = periods[index - 1];
    return !before || isNextPeriod(before, period);
  });
  return (
    continuous &&
    current.every((period, index) => {
      const before = previous[index];
      return before && day(period.end) - day(period.start) === day(before.end) - day(before.start);
    })
  );
}

export function buildOverview(reports: ReportSummary[], selection: string) {
  const periods = groupPeriods(reports);
  const options = periods.map(({ key, start, end }) => ({
    value: key,
    label: formatDateRange(start, end),
  }));
  options.reverse();
  options.unshift({ value: 'all', label: 'Всё время' });
  if (periods.length > 12) options.unshift({ value: 'last12', label: 'Последние 12 периодов' });
  if (periods.length > 4) options.unshift({ value: 'last4', label: 'Последние 4 периода' });

  const active = options.some(({ value }) => value === selection) ? selection : 'all';
  const index = periods.findIndex((period) => period.key === active);
  const count = active === 'last4' ? 4 : active === 'last12' ? 12 : periods.length;
  const start = index >= 0 ? index : Math.max(0, periods.length - count);
  const selected = periods.slice(start, index >= 0 ? index + 1 : undefined);
  const previous = periods.slice(Math.max(0, start - selected.length), start);
  const selectedReports = selected.flatMap((period) => period.reports);
  selectedReports.sort((a, b) => b.periodEnd.localeCompare(a.periodEnd));
  const comparison = comparablePeriods(selected, previous)
    ? {
        periods: previous,
        label: rangeLabel(previous),
        totals: summarize(previous.flatMap((period) => period.reports)),
      }
    : null;
  return {
    active,
    options,
    selected,
    comparison,
    selectedReports,
    hasHistory: periods.length > 1,
    periodLabel: rangeLabel(selected),
    current: summarize(selectedReports),
  };
}

export function changePercent(current: number, previous: number) {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export function formatPercent(value: number) {
  return `${value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%`;
}
