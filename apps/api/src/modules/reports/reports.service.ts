import crypto from 'node:crypto';
import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import type {
  ExpenseCategory,
  Marketplace,
  ReportSummaryDto,
  UploadedReportItemDto,
} from './reports.schema.js';
import { HttpError } from '../../core/http.js';
import { reportOperations, reports, stagedOperations, type ReportRow } from './reports.tables.js';
import { calculatePayout, type ParsedReport } from './reports.calculation.js';

const OPERATIONS_PAGE_SIZE = 100;

function toReportSummaryDto(row: ReportRow): ReportSummaryDto {
  return {
    id: row.id,
    marketplace: row.marketplace,
    externalReportId: row.externalReportId,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    lineCount: row.lineCount,
    salesKopecks: row.salesKopecks,
    payoutKopecks: row.breakdown
      ? calculatePayout(row.salesKopecks, row.breakdown)
      : row.payoutKopecks,
    breakdown: row.breakdown,
    unclassifiedCount: row.unclassifiedCount,
  };
}

export async function listShopReports(
  db: AppDb,
  shopId: string,
  marketplace: Marketplace | 'all' = 'wb',
): Promise<ReportSummaryDto[]> {
  const rows = await db
    .select()
    .from(reports)
    .where(
      and(
        eq(reports.shopId, shopId),
        marketplace === 'all' ? undefined : eq(reports.marketplace, marketplace),
      ),
    )
    .orderBy(desc(reports.periodEnd), desc(reports.updatedAt));

  return rows.map(toReportSummaryDto);
}

export async function upsertParsedReports(
  db: Pick<AppDb, 'transaction'>,
  params: { shopId: string; marketplace?: Marketplace } & (
    | { parsed: ParsedReport[] }
    | { staged: Omit<ParsedReport, 'operations'>[] }
  ),
): Promise<UploadedReportItemDto[]> {
  return db.transaction(async (tx) => {
    const results: UploadedReportItemDto[] = [];

    const items =
      'parsed' in params
        ? params.parsed
        : params.staged.map((report) => ({ ...report, operations: null }));
    for (const item of items) {
      const id = crypto.randomUUID();
      const values = {
        periodStart: item.periodStart,
        periodEnd: item.periodEnd,
        lineCount: item.lineCount,
        salesKopecks: item.salesKopecks,
        payoutKopecks: item.payoutKopecks,
        breakdown: item.breakdown,
        unclassifiedCount: item.unclassifiedCount,
        updatedAt: new Date(),
      };

      const [saved] = await tx
        .insert(reports)
        .values({
          id,
          shopId: params.shopId,
          marketplace: params.marketplace ?? 'wb',
          externalReportId: item.externalReportId,
          ...values,
        })
        .onConflictDoUpdate({
          target: [reports.shopId, reports.marketplace, reports.externalReportId],
          set: values,
        })
        .returning();
      if (!saved) throw new Error('Failed to save report');

      // An upsert preserves the existing id, including when another import wins the race.
      const created = saved.id === id;
      if (!created)
        await tx.delete(reportOperations).where(eq(reportOperations.reportId, saved.id));
      if (item.operations === null) {
        const inserted = await tx.insert(reportOperations).select(
          tx
            .select({
              reportId: sql<string>`${saved.id}::text`.as('report_id'),
              sourceRow: stagedOperations.sourceRow,
              data: stagedOperations.data,
            })
            .from(stagedOperations)
            .where(
              and(
                eq(stagedOperations.shopId, params.shopId),
                eq(stagedOperations.externalReportId, item.externalReportId),
              ),
            ),
        );
        if (inserted.count !== item.lineCount) throw new Error('Incomplete staged report');
      } else {
        for (let start = 0; start < item.operations.length; start += 1000) {
          await tx.insert(reportOperations).values(
            item.operations.slice(start, start + 1000).map((data) => ({
              reportId: saved.id,
              sourceRow: data.sourceRow,
              data,
            })),
          );
        }
      }
      results.push({
        ...toReportSummaryDto(saved),
        status: created ? 'created' : 'updated',
      });
    }

    return results;
  });
}

export async function groupArticleOperations(
  db: AppDb,
  shopId: string,
  reportIds: string[],
  metric: 'sales' | 'payout' | 'expenses' | ExpenseCategory,
) {
  const data = reportOperations.data;
  const article = sql<string | null>`nullif(trim(${data}->>'article'), '')`;
  const sales = sql`(${data}->>'salesKopecks')::bigint`;
  const payout = sql`(${data}->>'payoutKopecks')::bigint`;
  const amount =
    metric === 'sales'
      ? sales
      : metric === 'payout'
        ? payout
        : metric === 'expenses'
          ? sql`${sales} - ${payout}`
          : sql`(${data}->'breakdown'->>${metric})::bigint`;
  return db
    .select({
      reportId: reportOperations.reportId,
      article,
      entries: count(),
      kopecks: sql<number>`sum(${amount})`.mapWith(Number),
      reversals: sql<number>`sum(greatest(-${sales}, 0))`.mapWith(Number),
    })
    .from(reportOperations)
    .innerJoin(reports, eq(reports.id, reportOperations.reportId))
    .where(and(eq(reports.shopId, shopId), inArray(reports.id, reportIds)))
    .groupBy(reportOperations.reportId, article);
}

export async function countExpenseOperations(
  db: AppDb,
  shopId: string,
  reportIds: string[],
  category: ExpenseCategory,
) {
  const amount = sql`(${reportOperations.data}->'breakdown'->>${category})::bigint`;
  return db
    .select({
      reportId: reportOperations.reportId,
      entries: count(),
      kopecks: sql<number>`sum(${amount})`.mapWith(Number),
    })
    .from(reportOperations)
    .innerJoin(reports, eq(reports.id, reportOperations.reportId))
    .where(and(eq(reports.shopId, shopId), inArray(reports.id, reportIds), sql`${amount} <> 0`))
    .groupBy(reportOperations.reportId);
}

export async function listReportOperations(
  db: AppDb,
  shopId: string,
  reportId: string,
  category: ExpenseCategory,
  offset: number,
) {
  const [report] = await db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.id, reportId), eq(reports.shopId, shopId)))
    .limit(1);
  if (!report) throw new HttpError(404, 'Отчёт не найден');
  const amount = sql<number>`(${reportOperations.data}->'breakdown'->>${category})::bigint`;
  const filter = and(eq(reportOperations.reportId, reportId), sql`${amount} <> 0`);
  return db.transaction(
    async (tx) => {
      const [totals] = await tx
        .select({ total: count(), totalKopecks: sql<string>`coalesce(sum(${amount}), 0)` })
        .from(reportOperations)
        .where(filter);
      const rows = await tx
        .select({ data: reportOperations.data })
        .from(reportOperations)
        .where(filter)
        .orderBy(asc(reportOperations.sourceRow))
        .limit(OPERATIONS_PAGE_SIZE)
        .offset(offset);
      return {
        pageSize: OPERATIONS_PAGE_SIZE,
        operations: rows.map(({ data }) => ({
          ...data,
          payoutKopecks: calculatePayout(data.salesKopecks, data.breakdown),
        })),
        total: totals?.total ?? 0,
        totalKopecks: Number(totals?.totalKopecks ?? 0),
      };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
}
