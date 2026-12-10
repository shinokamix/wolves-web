import { readSheet, type CellValue, type Row } from 'read-excel-file/node';
import { HttpError } from '../../core/http.js';

export type ParsedReport = {
  externalReportId: string;
  periodStart: string;
  periodEnd: string;
  lineCount: number;
  salesKopecks: number;
  payoutKopecks: number;
};

type ReportGroup = Omit<ParsedReport, 'periodStart' | 'periodEnd'> & {
  periodStart: string | null;
  periodEnd: string | null;
};

function notePeriod(group: ReportGroup, operationDate: string | null) {
  if (!operationDate) {
    return;
  }
  if (!group.periodStart || operationDate < group.periodStart) {
    group.periodStart = operationDate;
  }
  if (!group.periodEnd || operationDate > group.periodEnd) {
    group.periodEnd = operationDate;
  }
}

type ColumnKey =
  | 'reportId'
  | 'docType'
  | 'operation'
  | 'orderDate'
  | 'saleDate'
  | 'retailAmount'
  | 'forPay'
  | 'deliveryRub'
  | 'penalty'
  | 'additionalPayment'
  | 'storage'
  | 'deduction'
  | 'acceptance';

const HEADER_ENTRIES: readonly (readonly [ColumnKey, readonly string[]])[] = [
  ['reportId', ['номер отчета', '№ отчета', 'id отчета']],
  ['docType', ['тип документа']],
  ['operation', ['обоснование для оплаты']],
  ['orderDate', ['дата заказа покупателем']],
  ['saleDate', ['дата продажи']],
  ['retailAmount', ['вайлдберриз реализовал товар (пр)']],
  ['forPay', ['к перечислению продавцу за реализованный товар']],
  ['deliveryRub', ['услуги по доставке товара покупателю']],
  ['penalty', ['общая сумма штрафов', 'штрафы']],
  ['additionalPayment', ['доплаты']],
  ['storage', ['хранение']],
  ['deduction', ['удержания', 'прочие удержания']],
  ['acceptance', ['платная приемка', 'приемка']],
];

const COMP_OP_RE = /компенсац|возмещен|оплата брака|потерянн/i;

const norm = (value: string) => value.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();

type RawCell = CellValue | null | undefined;

function readStr(value: RawCell): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const text = value instanceof Date ? value.toISOString() : String(value).trim();
  return text.length > 0 ? text : null;
}

function readNum(value: RawCell): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value !== 'string') {
    return 0;
  }
  const parsed = Number(value.replace(/[\s\u00a0]+/g, '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

const toKopecks = (value: RawCell) => Math.round(readNum(value) * 100);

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

function findHeaderRow(rows: Row[]): {
  index: number;
  cols: Partial<Record<ColumnKey, number>>;
} | null {
  const limit = Math.min(rows.length, 15);
  for (let index = 0; index < limit; index += 1) {
    const row = rows[index];
    if (!row) {
      continue;
    }
    const cols: Partial<Record<ColumnKey, number>> = {};
    row.forEach((cell, colIndex) => {
      const text = readStr(cell);
      if (!text) {
        return;
      }
      const header = norm(text);
      for (const [key, aliases] of HEADER_ENTRIES) {
        if (cols[key] === undefined && aliases.includes(header)) {
          cols[key] = colIndex;
        }
      }
    });
    if (
      cols.operation !== undefined &&
      (cols.retailAmount !== undefined ||
        cols.forPay !== undefined ||
        cols.deliveryRub !== undefined)
    ) {
      return { index, cols };
    }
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

  const groups = new Map<string, ReportGroup>();

  for (let rowIndex = header.index + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    if (!row) {
      continue;
    }
    const cell = (key: ColumnKey) => {
      const col = header.cols[key];
      return col !== undefined ? row[col] : undefined;
    };

    const rawOperation = readStr(cell('operation'));
    if (!rawOperation) {
      continue;
    }
    const opNorm = norm(rawOperation);
    if (opNorm === 'итого' || opNorm.startsWith('итого ')) {
      continue;
    }

    const docNorm = norm(readStr(cell('docType')) ?? '');
    const operationDate = readIsoDate(cell('saleDate')) ?? readIsoDate(cell('orderDate'));
    const rawRetail = toKopecks(cell('retailAmount'));
    const rawForPay = toKopecks(cell('forPay'));
    const isReturn =
      opNorm === 'возврат' ||
      opNorm === 'сторно продаж' ||
      (docNorm === 'возврат' && !opNorm.includes('сторно возврат'));
    const isSale =
      opNorm === 'продажа' ||
      opNorm === 'сторно возвратов' ||
      (docNorm === 'продажа' && rawRetail !== 0 && !isReturn);
    const isCompensation =
      !isSale && !isReturn && COMP_OP_RE.test(opNorm) && rawRetail === 0 && rawForPay !== 0;

    let salesKopecks = 0;
    let payoutKopecks = 0;
    if (isSale) {
      salesKopecks = Math.abs(rawRetail);
      payoutKopecks = Math.abs(rawForPay);
    } else if (isReturn) {
      salesKopecks = -Math.abs(rawRetail);
      payoutKopecks = -Math.abs(rawForPay);
    } else if (isCompensation) {
      payoutKopecks = rawForPay;
    }
    payoutKopecks += toKopecks(cell('additionalPayment'));
    payoutKopecks -=
      toKopecks(cell('deliveryRub')) +
      toKopecks(cell('storage')) +
      toKopecks(cell('acceptance')) +
      toKopecks(cell('penalty')) +
      toKopecks(cell('deduction'));

    const externalReportId = readStr(cell('reportId'));
    if (!externalReportId) {
      throw new HttpError(
        400,
        'Не найден номер отчёта. В детализации должна быть колонка «Номер отчета».',
      );
    }

    const existing = groups.get(externalReportId);
    if (existing) {
      existing.lineCount += 1;
      existing.salesKopecks += salesKopecks;
      existing.payoutKopecks += payoutKopecks;
      notePeriod(existing, operationDate);
    } else {
      const created: ReportGroup = {
        externalReportId,
        periodStart: null,
        periodEnd: null,
        lineCount: 1,
        salesKopecks,
        payoutKopecks,
      };
      notePeriod(created, operationDate);
      groups.set(externalReportId, created);
    }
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
    return {
      externalReportId: group.externalReportId,
      periodStart: group.periodStart,
      periodEnd: group.periodEnd,
      lineCount: group.lineCount,
      salesKopecks: group.salesKopecks,
      payoutKopecks: group.payoutKopecks,
    };
  });
}
