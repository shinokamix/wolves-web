import { HttpError } from '../../core/http.js';
import type { FinanceRow } from '../wb/index.js';
const compensations = new Set([
  'компенсация',
  'оплата брака',
  'оплата потерянного товара',
  'компенсация ущерба',
]);

const normalizeLabel = (value: string) =>
  value.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();

function toKopecks(value: unknown, row: number): number {
  if (value == null || value === '') return 0;
  const text =
    typeof value === 'string'
      ? value.replace(/\s/g, '').replace(',', '.')
      : typeof value === 'number'
        ? String(value)
        : '';
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (match) {
    const fraction = (match[3] ?? '').padEnd(3, '0');
    const rounded = Number(match[2] + fraction.slice(0, 2)) + Number(Number(fraction[2]) >= 5);
    if (Number.isSafeInteger(rounded)) return match[1] === '-' ? -rounded : rounded;
  }
  throw new HttpError(400, `Строка ${row}: проверьте формат денежных сумм.`);
}

export function operation(row: FinanceRow, index: number) {
  if (row.currency !== 'RUB') throw new HttpError(400, 'Поддерживаются только операции в рублях.');
  const date = row.rrDate ?? row.dateFrom;
  const money = (value: string | number) => toKopecks(value, index + 1);
  const retail = money(row.retailAmount);
  const forPay = money(row.forPay);
  const label = normalizeLabel(row.sellerOperName);
  const isReturn = label === 'возврат' || label === 'сторно продаж';
  const isSale = label === 'продажа' || label === 'сторно возвратов';
  const direction = isSale ? 1 : isReturn ? -1 : 0;
  const isCompensation = retail === 0 && compensations.has(label);
  if (!direction && retail !== 0 && forPay === 0) {
    throw new HttpError(
      400,
      `Строка ${index + 1}: не удалось определить сумму продажи для «${row.sellerOperName}».`,
    );
  }
  const salesKopecks = direction * Math.abs(retail);
  const breakdown = {
    logistics: money(row.deliveryService),
    storage: money(row.paidStorage),
    acceptance: money(row.paidAcceptance),
    penalties: money(row.penalty),
    deductions: money(row.deduction),
    commission: salesKopecks - direction * Math.abs(forPay),
    adjustments: -money(row.additionalPayment) - (isCompensation ? forPay : 0),
    unclassified: !direction && !isCompensation ? -forPay : 0,
  };
  const expenses =
    breakdown.commission +
    breakdown.logistics +
    breakdown.storage +
    breakdown.acceptance +
    breakdown.penalties +
    breakdown.deductions +
    breakdown.adjustments;
  return {
    id: row.rrdId,
    date,
    article: row.vendorCode?.trim() || null,
    quantity: direction * Math.abs(row.quantity),
    operation: row.sellerOperName,
    amounts: {
      ...breakdown,
      sales: salesKopecks,
      payout: salesKopecks - expenses,
      expenses,
      returns: Math.max(-salesKopecks, 0),
    },
  };
}
