import { z } from 'zod';
import { HttpError } from '../../core/http.js';
import { createMockClient } from './mocks/data.js';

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
  quantity: z.int(),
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

export type FinanceRow = z.infer<typeof rowSchema>;
export type Period = { from: string; to: string };

export type WbClient = {
  getFinancialOperations: (range: Period) => Promise<FinanceRow[]>;
  getProducts?: (article?: string) => Promise<{ article: string; price: number }[]>;
  getStocks?: (
    article?: string,
  ) => Promise<{ article: string; warehouses: Record<string, number> }[]>;
  getOrders?: (
    range: Period,
    article?: string,
  ) => Promise<{
    byArticle: Record<string, { orders: number; returns: number }>;
    byDate: Record<string, number>;
  }>;
  getBalance?: () => Promise<Period & { unpaidKopecks: number }>;
};

export function createWbClient(token: string, signal: AbortSignal, mock: boolean): WbClient {
  if (mock) return createMockClient(signal);
  return { getFinancialOperations: (range) => getFinancialOperations(token, range, signal) };
}

async function getFinancialOperations(
  token: string,
  period: Period,
  signal: AbortSignal,
): Promise<FinanceRow[]> {
  signal.throwIfAborted();
  const rows: FinanceRow[] = [];
  let cursor = '0';
  for (;;) {
    const page = await fetchPage(token, period, cursor, signal);
    if (!page) return rows;
    const next = page.at(-1)?.rrdId;
    if (!next || BigInt(next) <= BigInt(cursor))
      throw new HttpError(502, 'WB повторил страницу операций.');
    cursor = next;
    for (const row of page) rows.push(row);
  }
}

async function fetchPage(
  token: string,
  { from: dateFrom, to: dateTo }: Period,
  cursor: string,
  signal: AbortSignal,
) {
  const params = JSON.stringify({
    dateFrom,
    dateTo,
    period: 'daily',
    limit: 100000,
    fields: Object.keys(rowSchema.shape),
  });
  const response = await fetch(
    'https://finance-api.wildberries.ru/api/finance/v1/sales-reports/detailed',
    {
      method: 'POST',
      headers: { Authorization: token, 'Content-Type': 'application/json' },
      body: `${params.slice(0, -1)},"rrdId":${cursor}}`,
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]),
    },
  ).catch(() => null);
  if (!response || response.status >= 500) throw new HttpError(503, 'WB временно недоступен.');
  if (response.status === 429)
    throw new HttpError(429, 'WB ограничил частоту запросов. Повторите позже.');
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
    throw new HttpError(503, 'Связь с WB прервалась.');
  });
  let rows: unknown;
  try {
    rows = JSON.parse(text, (key: string, value: unknown, context?: { source?: string }) => {
      if (
        (key === 'rrdId' || key === 'reportId') &&
        typeof value === 'number' &&
        !Number.isSafeInteger(value)
      )
        return context?.source;
      return value;
    });
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new HttpError(502, 'WB вернул некорректные операции.');
  }
  const parsed = z.array(rowSchema).min(1).max(100000).safeParse(rows);
  if (!parsed.success) throw new HttpError(502, 'WB вернул некорректные операции.');
  return parsed.data;
}
