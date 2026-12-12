import { z } from 'zod';
import { HttpError } from '../../core/http.js';
import { addOperation, toKopecks, type ParsedReport } from './reports.calculation.js';
import type { ReportSync } from './reports.tables.js';

const id = z.union([
  z.string().regex(/^[1-9]\d{0,18}$/),
  z.number().int().positive().transform(String),
]);
const money = z.union([z.string().regex(/^-?\d+(?:\.\d+)?$/), z.number()]);
const rowSchema = z.object({
  reportId: id,
  rrdId: id,
  dateFrom: z.iso.date(),
  dateTo: z.iso.date(),
  currency: z.string(),
  sellerOperName: z.string().trim().min(1),
  vendorCode: z.string().nullish(),
  rrDate: z.iso.date().nullish(),
  saleDt: z.string().nullish(),
  retailAmount: money,
  forPay: money,
  deliveryService: money,
  paidStorage: money,
  paidAcceptance: money,
  penalty: money,
  deduction: money,
  additionalPayment: money,
});

export const REQUEST_INTERVAL = 12 * 60 * 60 * 1000;

export class RetryLater extends Error {
  constructor(
    message: string,
    readonly delay = REQUEST_INTERVAL,
  ) {
    super(message);
  }
}

export async function fetchPage(request: typeof fetch, token: string, job: ReportSync) {
  const { dateFrom, dateTo, cursor } = job;
  const params = JSON.stringify({
    dateFrom,
    dateTo,
    period: 'weekly',
    limit: 100000,
    fields: Object.keys(rowSchema.shape),
  });
  const response = await request(
    'https://finance-api.wildberries.ru/api/finance/v1/sales-reports/detailed',
    {
      method: 'POST',
      headers: { Authorization: token, 'Content-Type': 'application/json' },
      body: `${params.slice(0, -1)},"rrdId":${cursor}}`,
      redirect: 'error',
      signal: AbortSignal.timeout(90000),
    },
  ).catch(() => null);
  if (!response || response.status >= 500) throw new RetryLater('WB временно недоступен.');
  if (response.status === 429) {
    const seconds = Number(
      response.headers.get('X-Ratelimit-Retry') ?? response.headers.get('Retry-After'),
    );
    throw new RetryLater(
      'WB ограничил частоту запросов.',
      Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 86400
        ? seconds * 1000
        : REQUEST_INTERVAL,
    );
  }
  if (response.status === 401 || response.status === 403)
    throw new HttpError(403, 'WB отклонил запрос. Проверьте доступ к финансам в настройках.');
  if (response.status === 402)
    throw new HttpError(
      402,
      'WB ограничил доступ к отчётам. Проверьте условия доступа в кабинете WB.',
    );
  if (response.status === 204) return null;
  if (response.status !== 200)
    throw new HttpError(400, 'WB не принял запрос. Проверьте период и подключение.');
  const text = await response.text().catch(() => {
    throw new RetryLater('Связь с WB прервалась.');
  });
  const rows: unknown = JSON.parse(
    text,
    (key: string, value: unknown, context?: { source?: string }) => {
      if (
        (key === 'rrdId' || key === 'reportId') &&
        typeof value === 'number' &&
        !Number.isSafeInteger(value)
      )
        return context?.source;
      return value;
    },
  );
  if (!Array.isArray(rows) || !rows.length || rows.length > 100000)
    throw new HttpError(400, 'WB вернул некорректную страницу отчёта.');
  const groups = new Map<string, ParsedReport>(
    job.partials.map((report) => [report.externalReportId, { ...report, operations: [] }]),
  );
  let nextCursor = cursor;
  for (const raw of rows) {
    const row = rowSchema.parse(raw);
    if (row.currency !== 'RUB') throw new HttpError(400, 'Поддерживаются только отчёты в рублях.');
    if (row.dateFrom < dateFrom || row.dateTo > dateTo || row.dateFrom > row.dateTo)
      throw new HttpError(400, 'Период не охватывает отчёт целиком. Выберите больше недель.');
    nextCursor = row.rrdId;
    const sourceRow = (groups.get(row.reportId)?.lineCount ?? 0) + 1;
    addOperation(
      groups,
      row.reportId,
      {
        sourceRow,
        externalRowId: row.rrdId,
        article: row.vendorCode || null,
        operation: row.sellerOperName,
        occurredOn: row.rrDate ?? row.saleDt?.slice(0, 10) ?? null,
        retailAmountKopecks: toKopecks(row.retailAmount, sourceRow),
        forPayKopecks: toKopecks(row.forPay, sourceRow),
        additionalPayment: toKopecks(row.additionalPayment, sourceRow),
        fees: {
          logistics: toKopecks(row.deliveryService, sourceRow),
          storage: toKopecks(row.paidStorage, sourceRow),
          acceptance: toKopecks(row.paidAcceptance, sourceRow),
          penalties: toKopecks(row.penalty, sourceRow),
          deductions: toKopecks(row.deduction, sourceRow),
        },
      },
      row,
    );
  }
  if (BigInt(nextCursor) <= BigInt(cursor))
    throw new HttpError(400, 'WB повторил страницу отчёта. Загрузка остановлена.');
  return { groups, cursor: nextCursor, count: rows.length };
}
