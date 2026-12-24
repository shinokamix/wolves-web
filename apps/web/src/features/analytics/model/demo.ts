import { formatDateRange } from '@/shared/lib/format';
import { expenseCategories } from './overview';
import type { ExpenseCategory } from '../api/use-analytics';
const amounts: Partial<Record<ExpenseCategory, number>> = {
  commission: 231220,
  logistics: 89340,
  storage: 11520,
  acceptance: 2700,
};
const sales = 1284560 * 100;
const withheld = Object.values(amounts).reduce((sum, value) => sum + value * 100, 0);
export const demoWeek = {
  period: formatDateRange('2026-05-25', '2026-05-31'),
  sales,
  withheld,
  payout: sales - withheld,
  expenses: expenseCategories.flatMap(({ category, label }) =>
    amounts[category] ? [{ category, label, amount: amounts[category] * 100 }] : [],
  ),
};
