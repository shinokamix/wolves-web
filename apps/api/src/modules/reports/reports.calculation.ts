import { HttpError } from '../../core/http.js';
import {
  ExpenseCategorySchema,
  type ExpenseBreakdown,
  type ReportOperation,
} from './reports.schema.js';

export type ParsedReport = {
  externalReportId: string;
  periodStart: string;
  periodEnd: string;
  lineCount: number;
  salesKopecks: number;
  payoutKopecks: number;
  breakdown: ExpenseBreakdown;
  operations: ReportOperation[];
  unclassifiedCount: number;
};

const compensations = new Set([
  'компенсация',
  'оплата брака',
  'оплата потерянного товара',
  'компенсация ущерба',
]);

export const normalizeLabel = (value: string) =>
  value.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();

export function toKopecks(value: unknown, row: number): number {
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

type OperationInput = Omit<ReportOperation, 'salesKopecks' | 'payoutKopecks' | 'breakdown'> & {
  fees: Pick<ExpenseBreakdown, 'logistics' | 'storage' | 'acceptance' | 'penalties' | 'deductions'>;
  additionalPayment: number;
};

export function addOperation(
  groups: Map<string, ParsedReport>,
  externalReportId: string,
  { fees, additionalPayment, ...input }: OperationInput,
  period?: { dateFrom: string; dateTo: string },
) {
  const label = normalizeLabel(input.operation);
  const isReturn = label === 'возврат' || label === 'сторно продаж';
  const isSale = label === 'продажа' || label === 'сторно возвратов';
  const direction = isSale ? 1 : isReturn ? -1 : 0;
  const { retailAmountKopecks: retail, forPayKopecks: forPay } = input;
  const isCompensation = retail === 0 && compensations.has(label);
  if (!direction && retail !== 0 && forPay === 0) {
    throw new HttpError(
      400,
      `Строка ${input.sourceRow}: не удалось определить сумму продажи для «${input.operation}».`,
    );
  }
  const salesKopecks = direction * Math.abs(retail);
  const breakdown = {
    ...fees,
    commission: salesKopecks - direction * Math.abs(forPay),
    adjustments: -additionalPayment - (isCompensation ? forPay : 0),
    unclassified: !direction && !isCompensation ? -forPay : 0,
  };
  const payoutKopecks = calculatePayout(salesKopecks, breakdown);
  const operation = { ...input, salesKopecks, payoutKopecks, breakdown };
  const periodStart = period?.dateFrom ?? input.occurredOn ?? '';
  const periodEnd = period?.dateTo ?? periodStart;
  const group = groups.get(externalReportId);
  if (!group) {
    groups.set(externalReportId, {
      externalReportId,
      periodStart,
      periodEnd,
      lineCount: 1,
      salesKopecks,
      payoutKopecks,
      breakdown: { ...breakdown },
      operations: [operation],
      unclassifiedCount: breakdown.unclassified ? 1 : 0,
    });
    return;
  }
  if (period && (periodStart !== group.periodStart || periodEnd !== group.periodEnd)) {
    throw new HttpError(400, 'WB вернул разные периоды для одного отчёта.');
  }
  if (periodStart && (!group.periodStart || periodStart < group.periodStart))
    group.periodStart = periodStart;
  if (periodEnd > group.periodEnd) group.periodEnd = periodEnd;
  group.operations.push(operation);
  if (breakdown.unclassified) group.unclassifiedCount++;
  for (const key of ExpenseCategorySchema.options) group.breakdown[key] += breakdown[key];
  group.lineCount++;
  group.salesKopecks += salesKopecks;
  group.payoutKopecks += payoutKopecks;
}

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
