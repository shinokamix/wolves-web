import { readSheet, type CellValue, type Row } from 'read-excel-file/node';
import {
  addOperation,
  normalizeLabel as norm,
  toKopecks,
  type ParsedReport,
} from './reports.calculation.js';
import { HttpError } from '../../core/http.js';

const MONEY_COLUMNS = {
  retailAmount: ['вайлдберриз реализовал товар (пр)'],
  forPay: ['к перечислению продавцу за реализованный товар'],
  deliveryRub: ['услуги по доставке товара покупателю'],
  penalty: ['общая сумма штрафов', 'штрафы'],
  additionalPayment: ['доплаты'],
  storage: ['хранение'],
  deduction: ['удержания', 'прочие удержания'],
  acceptance: [
    'платная приемка',
    'приемка',
    'обработка товара',
    'обработка товара при приемке',
    'услуги по обработке товара',
  ],
};

const COLUMNS = {
  article: ['артикул поставщика', 'артикул продавца'],
  reportId: ['номер отчета', '№ отчета', 'id отчета'],
  operation: ['обоснование для оплаты'],
  orderDate: ['дата заказа покупателем'],
  saleDate: ['дата продажи'],
  ...MONEY_COLUMNS,
};
type ColumnKey = keyof typeof COLUMNS;
type MoneyColumn = keyof typeof MONEY_COLUMNS;

type RawCell = CellValue | null | undefined;

function readStr(value: RawCell): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const text = value instanceof Date ? value.toISOString() : String(value).trim();
  return text.length > 0 ? text : null;
}

function readIsoDate(value: RawCell): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const text = readStr(value);
  if (!text) {
    return null;
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (iso) {
    return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }
  const ru = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(text);
  return ru ? `${ru[3]}-${ru[2]}-${ru[1]}` : null;
}

function findHeaderRow(rows: Row[]) {
  const limit = Math.min(rows.length, 15);
  for (let index = 0; index < limit; index += 1) {
    const row = rows[index];
    if (!row) {
      continue;
    }
    const headers = row.map((cell) => norm(readStr(cell) ?? ''));
    const cols = new Map<string, number>();
    for (const [key, aliases] of Object.entries(COLUMNS)) {
      const col = headers.findIndex((header) => aliases.includes(header));
      if (col >= 0) cols.set(key, col);
    }
    if (!cols.has('operation')) continue;
    const missing = Object.entries(MONEY_COLUMNS)
      .filter(([key]) => !cols.has(key))
      .map(([, aliases]) => `«${aliases[0]}»`);
    if (!cols.has('reportId')) missing.push('«номер отчёта»');
    if (!cols.has('saleDate') && !cols.has('orderDate'))
      missing.push('«дата продажи» или «дата заказа покупателем»');
    if (missing.length) {
      throw new HttpError(
        400,
        `В детализации WB нет колонок: ${missing.join(', ')}. Загрузите полный XLSX.`,
      );
    }
    return { index, cols };
  }
  return null;
}

export async function parseWbXlsx(buffer: ArrayBuffer): Promise<ParsedReport[]> {
  let rows: Row[];
  try {
    rows = await readSheet(Buffer.from(buffer));
  } catch {
    throw new HttpError(
      400,
      'Не удалось прочитать файл Excel. Загрузите файл .xlsx из раздела «Финансовые отчёты → Детализация» в ЛК Wildberries.',
    );
  }

  const header = findHeaderRow(rows);
  if (!header) {
    throw new HttpError(
      400,
      'Не найдены колонки отчёта реализации Wildberries («Обоснование для оплаты», «Вайлдберриз реализовал Товар (Пр)»). Загрузите файл «Детализация» из ЛК WB.',
    );
  }

  const groups = new Map<string, ParsedReport>();

  for (let rowIndex = header.index + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    if (!row) {
      continue;
    }
    const cell = (key: ColumnKey) => {
      const col = header.cols.get(key);
      return col !== undefined ? row[col] : undefined;
    };

    const rawOperation = readStr(cell('operation'));
    if (!rawOperation) {
      for (const key of Object.keys(MONEY_COLUMNS)) {
        const col = header.cols.get(key);
        if (col !== undefined && toKopecks(row[col], rowIndex + 1) !== 0) {
          throw new HttpError(400, `Строка ${rowIndex + 1}: не указано обоснование для оплаты.`);
        }
      }
      continue;
    }
    const opNorm = norm(rawOperation);
    if (opNorm === 'итого' || opNorm.startsWith('итого ')) {
      continue;
    }

    const operationDate = readIsoDate(cell('saleDate')) ?? readIsoDate(cell('orderDate'));
    const money = (key: MoneyColumn) => toKopecks(cell(key), rowIndex + 1);
    const externalReportId = readStr(cell('reportId'));
    if (!externalReportId) {
      throw new HttpError(
        400,
        'Не найден номер отчёта. В детализации должна быть колонка «Номер отчета».',
      );
    }

    addOperation(groups, externalReportId, {
      sourceRow: rowIndex + 1,
      occurredOn: operationDate,
      operation: rawOperation,
      article: readStr(cell('article')),
      retailAmountKopecks: money('retailAmount'),
      forPayKopecks: money('forPay'),
      additionalPayment: money('additionalPayment'),
      fees: {
        logistics: money('deliveryRub'),
        storage: money('storage'),
        acceptance: money('acceptance'),
        penalties: money('penalty'),
        deductions: money('deduction'),
      },
    });
  }

  if (groups.size === 0) {
    throw new HttpError(
      400,
      'В файле не найдено ни одной строки операций. Проверьте, что загружена детализация отчёта реализации WB.',
    );
  }

  return Array.from(groups.values(), (group) => {
    if (!group.periodStart || !group.periodEnd) {
      throw new HttpError(
        400,
        'В отчёте нет дат продажи или заказа. Загрузите детализацию из ЛК Wildberries.',
      );
    }
    return group;
  });
}
