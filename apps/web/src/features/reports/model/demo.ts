import { formatDateRange } from '@/shared/lib/format';
import type { ReportSummary } from '../api/use-reports';
import { expenseCategories, summarize } from './overview';

function week(
  start: string,
  sales: number,
  commission: number,
  logistics: number,
  storage: number,
  acceptance: number,
) {
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return {
    id: start,
    marketplace: 'wb',
    externalReportId: start,
    lineCount: 0,
    periodStart: start,
    periodEnd: end.toISOString().slice(0, 10),
    salesKopecks: sales * 100,
    payoutKopecks: (sales - commission - logistics - storage - acceptance) * 100,
    breakdown: {
      commission: commission * 100,
      logistics: logistics * 100,
      storage: storage * 100,
      acceptance: acceptance * 100,
      penalties: 0,
      deductions: 0,
      adjustments: 0,
      unclassified: 0,
    },
    unclassifiedCount: 0,
  } satisfies ReportSummary;
}

const featured = week('2026-05-25', 1284560, 231220, 89340, 11520, 2700);

export const demoWeek = {
  period: formatDateRange(featured.periodStart, featured.periodEnd),
  ...summarize([featured]),
  expenses: expenseCategories
    .filter(({ category }) => featured.breakdown[category] !== 0)
    .map(({ category, label }) => ({ category, label, amount: featured.breakdown[category] })),
};
