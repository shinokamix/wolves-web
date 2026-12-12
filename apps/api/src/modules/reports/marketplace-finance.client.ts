import { z } from '@hono/zod-openapi';
import { HttpError } from '../../core/http.js';
import { toKopecks, type ParsedReport } from './reports.calculation.js';
import { addMarketplaceOperation, parseMarketplaceXlsx } from './marketplace-xlsx.parser.js';
import type { SyncPeriod } from './reports.schema.js';

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

type Credentials = { accountId: string; apiKey: string };

async function readJson<T>(
  request: typeof fetch,
  url: string,
  schema: z.ZodType<T>,
  headers: Record<string, string>,
  body?: object,
) {
  const response = await request(url, {
    method: body ? 'POST' : 'GET',
    headers: body ? { ...headers, 'Content-Type': 'application/json' } : headers,
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (response?.status === 401 || response?.status === 403) {
    throw new HttpError(400, 'Площадка отклонила ключ. Проверьте ID и доступ к финансам.');
  }
  if (response?.status === 429)
    throw new HttpError(429, 'Площадка ограничила запросы. Повторите позже.');
  if (!response?.ok) throw new HttpError(503, 'Площадка не смогла выполнить запрос отчёта.');
  const result = schema.safeParse(await response.json().catch(() => null));
  if (!result.success) throw new HttpError(503, 'Площадка вернула отчёт в неожиданном формате.');
  return result.data;
}

const money = z.object({ amount: z.union([z.string(), z.number()]), currency: z.literal('RUB') });
const ozonPage = z.object({
  last_id: z.string().nullish(),
  accruals: z
    .array(
      z.object({
        accrual_id: z.union([z.string().min(1), z.int()]),
        total_amount: money,
        accrued_category: z.string(),
        posting: z
          .object({
            products: z.array(
              z.object({
                commission: z
                  .object({
                    sale_amount: money.nullish(),
                    sale_price: money.nullish(),
                    sale_commission: money.nullish(),
                  })
                  .nullish(),
                delivery: z
                  .object({
                    total_accrued: money.nullish(),
                    services: z.array(z.object({ accrued: money })).nullish(),
                  })
                  .nullish(),
              }),
            ),
          })
          .nullish(),
      }),
    )
    .nullish(),
});

export async function fetchOzonDay(request: typeof fetch, credentials: Credentials, date: string) {
  const reports = new Map<string, ParsedReport>();
  const seen = new Set<string>();
  const cursors = new Set<string>();
  let cursor = '';
  for (let page = 0; page < 50; page += 1) {
    const data = await readJson(
      request,
      'https://api-seller.ozon.ru/v1/finance/accrual/by-day',
      ozonPage,
      { 'Client-Id': credentials.accountId, 'Api-Key': credentials.apiKey },
      { date, last_id: cursor },
    );
    for (const row of data.accruals ?? []) {
      const externalRowId = String(row.accrual_id);
      if (seen.has(externalRowId)) continue;
      seen.add(externalRowId);
      const sourceRow = seen.size;
      const payoutKopecks = toKopecks(row.total_amount.amount, sourceRow);
      let salesKopecks = 0;
      let commission = 0;
      let logistics = 0;
      for (const product of row.posting?.products ?? []) {
        const sale = product.commission?.sale_amount ?? product.commission?.sale_price;
        salesKopecks += toKopecks(sale?.amount, sourceRow);
        commission -= toKopecks(product.commission?.sale_commission?.amount, sourceRow);
        if (product.delivery?.total_accrued) {
          logistics -= toKopecks(product.delivery.total_accrued.amount, sourceRow);
        } else {
          for (const service of product.delivery?.services ?? []) {
            logistics -= toKopecks(service.accrued.amount, sourceRow);
          }
        }
      }
      const residual = salesKopecks - commission - logistics - payoutKopecks;
      addMarketplaceOperation(
        reports,
        {
          sourceRow,
          externalRowId,
          occurredOn: date,
          article: null,
          salesKopecks,
          payoutKopecks,
          operation:
            row.accrued_category === 'POSTING'
              ? 'Начисление по отправлению'
              : 'Услуга или корректировка',
        },
        { commission, logistics, [residual < 0 ? 'adjustments' : 'deductions']: residual },
      );
    }
    if (!data.last_id) return [...reports.values()];
    if (cursors.has(data.last_id)) break;
    cursor = data.last_id;
    cursors.add(cursor);
  }
  throw new HttpError(503, 'Ozon не вернул все страницы отчёта. Повторите позже.');
}

const yandexUrl = 'https://api.partner.market.yandex.ru/v2/reports';

export async function generateYandexReport(
  request: typeof fetch,
  credentials: Credentials,
  period: SyncPeriod,
) {
  const response = await readJson(
    request,
    `${yandexUrl}/united-netting/generate?format=FILE&language=RU`,
    z.object({ result: z.object({ reportId: z.string().min(1) }) }),
    { 'Api-Key': credentials.apiKey },
    { businessId: Number(credentials.accountId), ...period },
  );
  return response.result.reportId;
}

export async function fetchYandexReport(
  request: typeof fetch,
  apiKey: string,
  id: string,
  period: SyncPeriod,
): Promise<{ status: 'pending' | 'failed' } | { status: 'completed'; reports: ParsedReport[] }> {
  const { result } = await readJson(
    request,
    `${yandexUrl}/info/${encodeURIComponent(id)}`,
    z.object({
      result: z.object({
        status: z.enum(['PENDING', 'PROCESSING', 'FAILED', 'DONE']),
        subStatus: z.string().optional(),
        file: z.string().optional(),
      }),
    }),
    { 'Api-Key': apiKey },
  );
  if (result.status === 'PENDING' || result.status === 'PROCESSING') return { status: 'pending' };
  if (result.subStatus === 'NO_DATA') return { status: 'completed', reports: [] };
  if (result.status === 'FAILED') return { status: 'failed' };
  const url = URL.canParse(result.file ?? '') ? new URL(result.file ?? '') : null;
  if (
    !url ||
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    !/(^|\.)(storage\.yandexcloud\.net|yandex\.net|yandex\.ru)$/.test(url.hostname)
  ) {
    throw new HttpError(503, 'Яндекс Маркет вернул неизвестный адрес файла.');
  }
  const response = await request(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!response?.ok || !response.body)
    throw new HttpError(503, 'Не удалось скачать отчёт Яндекс Маркета.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > MAX_UPLOAD_BYTES) {
        await reader.cancel();
        throw new HttpError(400, 'Отчёт больше 20 МБ. Укажите меньший период.');
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(503, 'Скачивание отчёта Яндекс Маркета прервалось.');
  } finally {
    reader.releaseLock();
  }
  const buffer = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.length;
  }
  const reports = await parseMarketplaceXlsx('yandex', buffer.buffer, period);
  return { status: 'completed', reports };
}
