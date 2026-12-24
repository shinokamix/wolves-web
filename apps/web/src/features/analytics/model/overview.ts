import type { Overview, ExpenseCategory } from '../api/use-analytics';
export type ReportPeriod = Overview['current']['trend'][number];
export type ReportTotals = ReportPeriod['totals'];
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

export function changePercent(current: number, previous: number) {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export function formatPercent(value: number) {
  return `${value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%`;
}
