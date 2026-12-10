import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import type { AppDb } from '../../core/db.js';
import type { ReportSummaryDto, UploadedReportItemDto } from './reports.schema.js';
import { reports, type ReportRow } from './reports.tables.js';
import type { ParsedReport } from './wb-xlsx.parser.js';

function toReportSummaryDto(row: ReportRow): ReportSummaryDto {
  return {
    id: row.id,
    externalReportId: row.externalReportId,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    lineCount: row.lineCount,
    salesKopecks: row.salesKopecks,
    payoutKopecks: row.payoutKopecks,
  };
}

export async function listShopReports(db: AppDb, shopId: string): Promise<ReportSummaryDto[]> {
  const rows = await db
    .select()
    .from(reports)
    .where(eq(reports.shopId, shopId))
    .orderBy(desc(reports.periodEnd), desc(reports.updatedAt));

  return rows.map(toReportSummaryDto);
}

export async function upsertParsedReports(
  db: AppDb,
  params: {
    shopId: string;
    parsed: ParsedReport[];
  },
): Promise<UploadedReportItemDto[]> {
  return db.transaction(async (tx) => {
    const results: UploadedReportItemDto[] = [];

    for (const item of params.parsed) {
      const [existing] = await tx
        .select()
        .from(reports)
        .where(
          and(
            eq(reports.shopId, params.shopId),
            eq(reports.externalReportId, item.externalReportId),
          ),
        )
        .limit(1);

      const now = new Date();
      const values = {
        periodStart: item.periodStart,
        periodEnd: item.periodEnd,
        lineCount: item.lineCount,
        salesKopecks: item.salesKopecks,
        payoutKopecks: item.payoutKopecks,
        updatedAt: now,
      };

      let saved: ReportRow | undefined;
      let status: 'created' | 'updated';

      if (existing) {
        status = 'updated';
        const [updated] = await tx
          .update(reports)
          .set(values)
          .where(eq(reports.id, existing.id))
          .returning();
        saved = updated;
      } else {
        status = 'created';
        const [created] = await tx
          .insert(reports)
          .values({
            id: crypto.randomUUID(),
            shopId: params.shopId,
            externalReportId: item.externalReportId,
            ...values,
          })
          .returning();
        saved = created;
      }

      if (!saved) {
        throw new Error(existing ? 'Failed to update report' : 'Failed to create report');
      }

      results.push({
        ...toReportSummaryDto(saved),
        status,
      });
    }

    return results;
  });
}
