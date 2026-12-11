import type { ExpenseBreakdown } from './reports.schema.js';

// Unknown transfers stay available for review and never change the payout.
export function calculatePayout(sales: number, fees: ExpenseBreakdown) {
  return (
    sales -
    fees.commission -
    fees.logistics -
    fees.storage -
    fees.acceptance -
    fees.penalties -
    fees.deductions -
    fees.adjustments
  );
}
