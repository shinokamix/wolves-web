import { formatDateRange } from '@/shared/lib/format';
import type { ReportSummary } from '../api/use-reports';
import { buildOverview, expenseCategories, summarize } from './overview';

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

export const { selected: demoPeriods } = buildOverview(
  [
    week('2026-03-09', 615200, 113500, 58200, 4900, 1300),
    week('2026-03-16', 780350, 146300, 63000, 4900, 1500),
    week('2026-03-23', 731940, 136100, 70400, 5400, 1800),
    week('2026-03-30', 814300, 150500, 71250, 5500, 2100),
    week('2026-04-06', 925100, 171200, 79100, 6550, 1200),
    week('2026-04-13', 753800, 142400, 76900, 7290, 2400),
    week('2026-04-20', 867500, 162600, 75600, 6150, 1700),
    week('2026-04-27', 1018600, 196000, 85000, 7000, 1920),
    week('2026-05-04', 946300, 178500, 81300, 6900, 2100),
    week('2026-05-11', 1104280, 209810, 72450, 8140, 1530),
    week('2026-05-18', 1075600, 201720, 86720, 9230, 3400),
    featured,
  ],
  'all',
);

export const demoWeek = {
  period: formatDateRange(featured.periodStart, featured.periodEnd),
  ...summarize([featured]),
  expenses: expenseCategories
    .filter(({ category }) => featured.breakdown[category] !== 0)
    .map(({ category, label }) => ({ category, label, amount: featured.breakdown[category] })),
};
