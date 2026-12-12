import { z } from '@hono/zod-openapi';
import { readSheet, type CellValue, type Row } from 'read-excel-file/node';
import { HttpError } from '../../core/http.js';
import { normalizeLabel, toKopecks, type ParsedReport } from './reports.calculation.js';
import {
  ExpenseCategorySchema,
  type AdditionalMarketplace,
  type ExpenseBreakdown,
  type ReportOperation,
  type SyncPeriod,
} from './reports.schema.js';

const formats = {
  ozon: {
    name: '«По начислениям» из кабинета Ozon',
    date: ['дата начисления'],
    operation: ['тип начисления'],
    amount: [
      'сумма итого',
      'сумма итого, руб.',
      'сумма итого, руб',
      'сумма итого, ₽',
      'сумма итого, rub',
    ],
    sku: ['артикул', 'sku'],
    group: ['группа услуг'],
  },
  yandex: {
    name: '«О платежах за период» из кабинета Яндекс Маркета',
    date: ['дата транзакции'],
    operation: ['источник транзакции', 'источники транзакций'],
    amount: ['сумма транзакции', 'сумма транзакции, ₽', 'сумма транзакции, руб.'],
    sku: ['ваш sku'],
    group: ['тип транзакции'],
  },
  megamarket: {
    name: 'Мегамаркета с колонками «Дата операции», «Операция», «Продажи, руб.» и «К выплате, руб.»',
    date: ['дата операции'],
    operation: ['операция'],
    amount: ['к выплате, руб.'],
    sales: ['продажи, руб.'],
    sku: ['артикул'],
  },
};

function readText(value?: CellValue | null) {
  return value == null ? '' : String(value).trim();
}

function readDate(value?: CellValue | null) {
  if (value instanceof Date && Number.isFinite(value.getTime()))
    return value.toISOString().slice(0, 10);
  const text = readText(value);
  const ru = /^(\d{2})\.(\d{2})\.(\d{4})(?:\s|$)/.exec(text);
  const date = ru ? `${ru[3]}-${ru[2]}-${ru[1]}` : text.slice(0, 10);
  return z.iso.date().safeParse(date).success ? date : null;
}

function readHeaders(row: Row, aliases: readonly string[]) {
  return row.findIndex((value) =>
    aliases.includes(normalizeLabel(readText(value).split('/').at(-1) ?? '')),
  );
}

export function expenseCategory(label: string, amount: number): keyof ExpenseBreakdown {
  if (/комисси|эквайринг|вознаграждение за продажу|прием платеж|перевод платеж/.test(label))
    return 'commission';
  if (/логистик|доставк|последняя миля|обработка возврат/.test(label)) return 'logistics';
  if (/хранени|размещение на склад/.test(label)) return 'storage';
  if (/приемк|обработка отправлен|сортировк/.test(label)) return 'acceptance';
  if (/штраф|неустойк/.test(label)) return 'penalties';
  return amount > 0 ? 'adjustments' : 'deductions';
}

export function addMarketplaceOperation(
  reports: Map<string, ParsedReport>,
  input: Omit<
    ReportOperation,
    'retailAmountKopecks' | 'forPayKopecks' | 'breakdown' | 'occurredOn'
  > & { occurredOn: string },
  fees: Partial<ExpenseBreakdown>,
) {
  const { occurredOn, salesKopecks, payoutKopecks } = input;
  const breakdown: ExpenseBreakdown = {
    commission: 0,
    logistics: 0,
    storage: 0,
    acceptance: 0,
    penalties: 0,
    deductions: 0,
    adjustments: 0,
    unclassified: 0,
    ...fees,
  };
  const operation = {
    ...input,
    retailAmountKopecks: salesKopecks,
    forPayKopecks: payoutKopecks,
    breakdown,
  };
  let report = reports.get(occurredOn);
  if (!report) {
    report = {
      externalReportId: occurredOn,
      periodStart: occurredOn,
      periodEnd: occurredOn,
      lineCount: 0,
      salesKopecks: 0,
      payoutKopecks: 0,
      breakdown: { ...breakdown },
      operations: [],
      unclassifiedCount: 0,
    };
    reports.set(occurredOn, report);
  } else {
    for (const key of ExpenseCategorySchema.options) report.breakdown[key] += breakdown[key];
  }
  report.lineCount += 1;
  report.salesKopecks += salesKopecks;
  report.payoutKopecks += payoutKopecks;
  report.operations.push(operation);
}

export async function parseMarketplaceXlsx(
  marketplace: AdditionalMarketplace,
  buffer: ArrayBuffer,
  period?: SyncPeriod,
): Promise<ParsedReport[]> {
  const format = formats[marketplace];
  let rows: Row[];
  try {
    rows = await readSheet(Buffer.from(buffer));
  } catch {
    throw new HttpError(400, `Не удалось прочитать XLSX. Проверьте файл ${format.name}.`);
  }

  for (const [index, row] of rows.slice(0, 20).entries()) {
    const dateColumn = readHeaders(row, format.date);
    const operationColumn = readHeaders(row, format.operation);
    const amountColumn = readHeaders(row, format.amount);
    const groupColumn = 'group' in format ? readHeaders(row, format.group) : -1;
    const salesColumn = 'sales' in format ? readHeaders(row, format.sales) : -1;
    const skuColumn = readHeaders(row, format.sku);
    if (dateColumn < 0 || operationColumn < 0 || amountColumn < 0) continue;
    if (
      (marketplace === 'yandex' && groupColumn < 0) ||
      (marketplace === 'megamarket' && salesColumn < 0)
    )
      continue;

    const reports = new Map<string, ParsedReport>();
    for (let i = index + 1; i < rows.length; i += 1) {
      const current = rows[i];
      if (!current) continue;
      const operation = readText(current[operationColumn]);
      const label = normalizeLabel(operation);
      const group = normalizeLabel(readText(current[groupColumn]));
      const amount = current[amountColumn];
      const sales = current[salesColumn];
      if (label.startsWith('итого') || (!readText(amount) && !readText(sales))) continue;
      const occurredOn = readDate(current[dateColumn]);
      if (
        !operation ||
        !occurredOn ||
        !readText(amount) ||
        (salesColumn >= 0 && !readText(sales))
      ) {
        throw new HttpError(400, `Строка ${i + 1}: проверьте дату, название операции и суммы.`);
      }
      if (period && (occurredOn < period.dateFrom || occurredOn > period.dateTo)) continue;

      let payoutKopecks = toKopecks(amount, i + 1);
      const isOzonSale =
        /^(выручка( за продажу)?|возврат выручки( за продажу)?|сумма реализации|возврат суммы реализации)$/.test(
          label,
        ) ||
        ((group === 'продажи' || group === 'возвраты') &&
          /^(продажа|возврат|реализация товара)$/.test(label));
      const isYandexSale =
        /^(платеж покупателя|возврат платежа покупателя|возврат оплаты покупателю)$/.test(label);
      if (marketplace === 'yandex' && /^(удержание|возврат)$/.test(group)) {
        payoutKopecks = -Math.abs(payoutKopecks);
      }
      const salesKopecks =
        marketplace === 'megamarket'
          ? toKopecks(sales, i + 1)
          : (marketplace === 'ozon' && isOzonSale) || (marketplace === 'yandex' && isYandexSale)
            ? payoutKopecks
            : 0;
      const article = readText(current[skuColumn]) || null;
      const delta = payoutKopecks - salesKopecks;
      addMarketplaceOperation(
        reports,
        {
          sourceRow: i + 1,
          occurredOn,
          operation,
          article,
          salesKopecks,
          payoutKopecks,
        },
        { [expenseCategory(label, delta)]: -delta },
      );
    }
    if (!reports.size && !period) throw new HttpError(400, 'В файле нет операций для импорта.');
    return [...reports.values()].toSorted((a, b) => a.periodStart.localeCompare(b.periodStart));
  }
  throw new HttpError(400, `Не найдены обязательные колонки. Загрузите XLSX ${format.name}.`);
}
