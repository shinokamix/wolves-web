import type { Overview, ExpenseCategory } from '../api/use-analytics';
export type ReportTotals = Overview['current']['totals'];
export const metrics = {
  sales: 'Продажи',
  profit: 'Прибыль',
  payout: 'К выплате',
  orders: 'Заказы',
  returns: 'Возвраты',
  withheld: 'Расходы WB',
};
export type Metric = keyof typeof metrics;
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
