import { createHash } from 'node:crypto';
import { and, eq, inArray, lte, asc } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import { HttpError } from '../../core/http.js';
import { decryptToken, shops, type ShopRow } from '../shops/index.js';
import type { SyncPeriod, SyncStatus } from './reports.schema.js';
import { upsertParsedReports } from './reports.service.js';
import { reportSyncs, stagedOperations, type ReportSync } from './reports.tables.js';
import { fetchPage, REQUEST_INTERVAL, RetryLater } from './wb-finance.client.js';

const tokenHash = (shop: ShopRow) =>
  createHash('sha256')
    .update(shop.wbTokenEncrypted ?? '')
    .digest('hex');
const connectionChanged = 'Подключение WB изменилось. Запустите синхронизацию заново.';

function requireToken(shop: ShopRow) {
  if (
    !shop.wbTokenEncrypted ||
    shop.wbTokenRejected ||
    !shop.wbTokenExpiresAt ||
    shop.wbTokenExpiresAt.getTime() <= Date.now()
  ) {
    throw new HttpError(400, 'Проверьте подключение Wildberries в настройках.');
  }
  return shop.wbTokenEncrypted;
}

function toStatus(job: ReportSync): SyncStatus {
  const {
    status,
    dateFrom,
    dateTo,
    processedRows,
    created,
    updated,
    lastSuccessAt,
    nextRequestAt,
    message,
    partials,
  } = job;
  const interrupted =
    status === 'running' && Date.now() > nextRequestAt.getTime() - REQUEST_INTERVAL + 180000;
  return {
    status: interrupted ? 'waiting' : status,
    dateFrom,
    dateTo,
    processedRows,
    created,
    updated,
    lastSuccessAt: lastSuccessAt?.toISOString() ?? null,
    nextRequestAt: nextRequestAt.toISOString(),
    message,
    preview: partials.length
      ? partials.reduce(
          (sum, item) => ({
            salesKopecks: sum.salesKopecks + item.salesKopecks,
            payoutKopecks: sum.payoutKopecks + item.payoutKopecks,
            unclassifiedCount: sum.unclassifiedCount + item.unclassifiedCount,
          }),
          { salesKopecks: 0, payoutKopecks: 0, unclassifiedCount: 0 },
        )
      : null,
  };
}

export async function getSync(db: AppDb, shop: ShopRow) {
  const [job] = await db.select().from(reportSyncs).where(eq(reportSyncs.shopId, shop.id));
  if (!job) return null;
  if (job.tokenHash !== tokenHash(shop) && job.status !== 'completed') {
    return toStatus({ ...job, status: 'failed', message: connectionChanged, partials: [] });
  }
  return toStatus(job);
}

export async function queueSync(db: AppDb, shop: ShopRow, period: SyncPeriod) {
  const { dateFrom, dateTo } = period;
  const today = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
  if (
    dateFrom < '2024-01-29' ||
    dateFrom > dateTo ||
    dateTo >= today ||
    new Date(dateFrom).getUTCDay() !== 1 ||
    new Date(dateTo).getUTCDay() !== 0 ||
    Date.parse(dateTo) - Date.parse(dateFrom) >= 84 * 86400000
  ) {
    throw new HttpError(
      400,
      'Выберите от 1 до 12 полных прошедших недель, начиная с 29 января 2024 года.',
    );
  }
  requireToken(shop);
  const now = new Date();
  const values = {
    shopId: shop.id,
    tokenHash: tokenHash(shop),
    dateFrom,
    dateTo,
    status: 'queued' as const,
    cursor: '0',
    processedRows: 0,
    created: 0,
    updated: 0,
    retries: 0,
    partials: [],
    message: null,
    nextRequestAt: now,
  };
  const [saved] = await db
    .insert(reportSyncs)
    .values(values)
    .onConflictDoUpdate({
      target: reportSyncs.shopId,
      set: values,
      setWhere: and(
        inArray(reportSyncs.status, ['completed', 'failed']),
        lte(reportSyncs.nextRequestAt, now),
      ),
    })
    .returning();
  if (!saved) throw new HttpError(409, 'Синхронизация уже запущена или лимит WB ещё не обновился.');
  return toStatus(saved);
}

async function claimSync(db: AppDb, shopId?: string) {
  return db.transaction(async (tx) => {
    const [due] = await tx
      .select()
      .from(reportSyncs)
      .where(
        and(
          shopId ? eq(reportSyncs.shopId, shopId) : undefined,
          inArray(reportSyncs.status, ['queued', 'waiting', 'running']),
          lte(reportSyncs.nextRequestAt, new Date()),
        ),
      )
      .orderBy(asc(reportSyncs.nextRequestAt))
      .limit(1)
      .for('update', { skipLocked: true });
    if (!due) return null;
    const [job] = await tx
      .update(reportSyncs)
      .set({
        status: 'running',
        message: null,
        nextRequestAt: new Date(Date.now() + REQUEST_INTERVAL),
      })
      .where(eq(reportSyncs.shopId, due.shopId))
      .returning();
    return job;
  });
}

async function savePage(db: AppDb, job: ReportSync, page: Awaited<ReturnType<typeof fetchPage>>) {
  const { shopId } = job;
  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(shops).where(eq(shops.id, shopId)).for('update');
    if (!current || tokenHash(current) !== job.tokenHash)
      throw new HttpError(409, connectionChanged);
    const filter = eq(reportSyncs.shopId, shopId);
    if (page) {
      const partials: ReportSync['partials'] = [];
      for (const { operations, ...summary } of page.groups.values()) {
        partials.push(summary);
        for (let start = 0; start < operations.length; start += 1000) {
          await tx.insert(stagedOperations).values(
            operations.slice(start, start + 1000).map((data) => ({
              shopId,
              externalReportId: summary.externalReportId,
              externalRowId: data.externalRowId!,
              sourceRow: data.sourceRow,
              data,
            })),
          );
        }
      }
      await tx
        .update(reportSyncs)
        .set({
          status: 'waiting',
          partials,
          cursor: page.cursor,
          processedRows: job.processedRows + page.count,
          retries: 0,
        })
        .where(filter);
      return;
    }
    const results = await upsertParsedReports(tx, { shopId, staged: job.partials });
    const created = results.filter((item) => item.status === 'created').length;
    await tx.delete(stagedOperations).where(eq(stagedOperations.shopId, shopId));
    await tx
      .update(reportSyncs)
      .set({
        status: 'completed',
        created,
        updated: results.length - created,
        partials: [],
        lastSuccessAt: new Date(),
      })
      .where(filter);
  });
}

export async function runSync(db: AppDb, request: typeof fetch, shopId?: string) {
  const job = await claimSync(db, shopId);
  if (!job) return;
  let requested = false;
  try {
    const [shop] = await db.select().from(shops).where(eq(shops.id, job.shopId));
    if (!shop || tokenHash(shop) !== job.tokenHash) throw new HttpError(409, connectionChanged);
    const token = decryptToken(requireToken(shop), job.shopId);
    requested = true;
    const page = await fetchPage(request, token, job);
    await savePage(db, job, page);
  } catch (error) {
    const filter = eq(reportSyncs.shopId, job.shopId);
    if (error instanceof RetryLater && job.retries < 3) {
      await db
        .update(reportSyncs)
        .set({
          status: 'waiting',
          message: error.message,
          retries: job.retries + 1,
          nextRequestAt: new Date(Date.now() + error.delay),
        })
        .where(filter);
      return;
    }
    const message =
      error instanceof HttpError || error instanceof RetryLater
        ? error.message
        : 'Не удалось обработать отчёт WB. Попробуйте загрузить XLSX.';
    await db.transaction(async (tx) => {
      await tx.delete(stagedOperations).where(eq(stagedOperations.shopId, job.shopId));
      await tx
        .update(reportSyncs)
        .set({
          status: 'failed',
          message,
          partials: [],
          nextRequestAt: requested ? job.nextRequestAt : new Date(),
        })
        .where(filter);
    });
  }
}
