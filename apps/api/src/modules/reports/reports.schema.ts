import { z } from '@hono/zod-openapi';

export const MarketplaceSchema = z.enum(['wb', 'ozon', 'yandex', 'megamarket']);
export type Marketplace = z.infer<typeof MarketplaceSchema>;
export const AdditionalMarketplaceSchema = MarketplaceSchema.exclude(['wb']);
export type AdditionalMarketplace = z.infer<typeof AdditionalMarketplaceSchema>;
export const ApiMarketplaceSchema = MarketplaceSchema.extract(['ozon', 'yandex']);
export type ApiMarketplace = z.infer<typeof ApiMarketplaceSchema>;

export const ExpenseBreakdownSchema = z.object({
  commission: z.number().int(),
  logistics: z.number().int(),
  storage: z.number().int(),
  acceptance: z.number().int(),
  penalties: z.number().int(),
  deductions: z.number().int(),
  adjustments: z.number().int(),
  unclassified: z.number().int(),
});
export type ExpenseBreakdown = z.infer<typeof ExpenseBreakdownSchema>;

export const ExpenseCategorySchema = ExpenseBreakdownSchema.keyof();
export type ExpenseCategory = z.infer<typeof ExpenseCategorySchema>;

export const ReportOperationSchema = z.object({
  sourceRow: z.number().int(),
  externalRowId: z.string().optional(),
  occurredOn: z.string().nullable(),
  operation: z.string(),
  article: z.string().nullable(),
  retailAmountKopecks: z.number().int(),
  forPayKopecks: z.number().int(),
  salesKopecks: z.number().int(),
  payoutKopecks: z.number().int(),
  breakdown: ExpenseBreakdownSchema,
});
export type ReportOperation = z.infer<typeof ReportOperationSchema>;

export const ReportOperationsResponseSchema = z.object({
  pageSize: z.number().int().positive(),
  operations: z.array(ReportOperationSchema),
  total: z.number().int(),
  totalKopecks: z.number().int(),
});

export const ReportSummarySchema = z.object({
  id: z.string(),
  marketplace: MarketplaceSchema,
  externalReportId: z.string(),
  periodStart: z.string(),
  periodEnd: z.string(),
  lineCount: z.number().int(),
  salesKopecks: z.number().int(),
  payoutKopecks: z.number().int(),
  breakdown: ExpenseBreakdownSchema.nullable(),
  unclassifiedCount: z.number().int(),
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

export const SyncPeriodSchema = z.object({ dateFrom: z.iso.date(), dateTo: z.iso.date() });
export type SyncPeriod = z.infer<typeof SyncPeriodSchema>;

export const SyncStatusSchema = SyncPeriodSchema.extend({
  status: z.enum(['queued', 'running', 'waiting', 'completed', 'failed']),
  processedRows: z.number().int(),
  created: z.number().int(),
  updated: z.number().int(),
  lastSuccessAt: z.string().nullable(),
  nextRequestAt: z.string(),
  message: z.string().nullable(),
  preview: z
    .object({
      salesKopecks: z.number().int(),
      payoutKopecks: z.number().int(),
      unclassifiedCount: z.number().int(),
    })
    .nullable(),
});
export type SyncStatus = z.infer<typeof SyncStatusSchema>;
