import { z } from '@hono/zod-openapi';

export const ReportSummarySchema = z.object({
  id: z.string(),
  externalReportId: z.string(),
  periodStart: z.string(),
  periodEnd: z.string(),
  lineCount: z.number().int(),
  salesKopecks: z.number().int(),
  payoutKopecks: z.number().int(),
});

export type ReportSummaryDto = z.infer<typeof ReportSummarySchema>;

export const ReportsListResponseSchema = z.object({
  reports: z.array(ReportSummarySchema),
});

export const UploadedReportItemSchema = ReportSummarySchema.extend({
  status: z.enum(['created', 'updated']),
});

export type UploadedReportItemDto = z.infer<typeof UploadedReportItemSchema>;

export const UploadReportsResponseSchema = z.object({
  uploaded: z.array(UploadedReportItemSchema),
});
