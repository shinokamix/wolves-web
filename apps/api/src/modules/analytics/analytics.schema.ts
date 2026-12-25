import { z } from '@hono/zod-openapi';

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

export const periodSchema = z.enum(['7d', '30d', '90d', '180d']);
const money = z.number().int();
const netFields = {
  tax: money.nullable().optional(),
  margin: z.number().nullable().optional(),
};
const totals = z.object({
  ...netFields,
  profit: money.nullable(),
  sales: money,
  payout: money,
  withheld: money,
  returns: money,
  orders: z.int().nonnegative().nullable(),
  unclassifiedCount: z.number().int(),
});
const point = z.object({ start: z.string(), end: z.string(), totals });
const summary = point.extend({ trend: z.array(point) });
export const overviewSchema = z.object({
  current: summary,
  costCoverage: z
    .object({ total: z.int(), filled: z.int(), missingArticle: z.boolean() })
    .nullable(),
  topProducts: z.array(z.object({ article: z.string(), sales: money })).max(4),
  expenses: ExpenseBreakdownSchema,
  updatedAt: z.string(),
  hasData: z.boolean(),
});
export const detailsSchema = z.object({
  pageSize: z.number(),
  total: z.number(),
  totalKopecks: money,
  operations: z.array(
    z.object({
      id: z.string(),
      date: z.string(),
      article: z.string().nullable(),
      operation: z.string(),
      amount: money,
    }),
  ),
});
export const metric = z.enum([
  'sales',
  'payout',
  'expenses',
  'returns',
  ...ExpenseCategorySchema.options,
]);
export type Metric = z.infer<typeof metric>;
const date = z.string().refine((value) => z.iso.date().safeParse(value).success);
export const period = {
  period: z
    .enum(['latest', 'previous', 'all', 'range', '7d', '14d', '30d', '90d', '180d'])
    .describe(
      'latest — последняя завершённая неделя, previous — предпоследняя, 7d/14d/30d/90d/180d — последние завершённые дни, all — 180 дней, range — даты включительно.',
    ),
  from: date.optional().describe('Начало периода YYYY-MM-DD для range.'),
  to: date.optional().describe('Конец периода YYYY-MM-DD для range.'),
};
const valueField = z.enum(['current', 'previous', 'delta']);
export const metricsQuery = z.object({
  metrics: z
    .array(metric)
    .min(1)
    .max(12)
    .describe(
      'Продажи за вычетом возвратов, начисление WB, расходы, возвраты со сторно продаж или статьи расходов.',
    ),
  ...period,
  groupBy: z
    .enum(['shop', 'period', 'article', 'operation'])
    .describe('Итог, динамика по дням, артикулы или виды операций.'),
  compareWith: z
    .enum(['previous'])
    .optional()
    .describe('Только для сравнения с предыдущим периодом такой же длины.'),
  articles: z
    .array(z.string().trim().min(1).max(200))
    .max(30)
    .optional()
    .describe(
      'Если указаны коды товаров, передай их дословно. Без фильтра учитывается весь магазин.',
    ),
  filters: z
    .array(
      z.object({
        metric,
        field: valueField,
        op: z.enum(['gt', 'lt', 'eq']),
        value: z.number().min(-1e13).max(1e13).multipleOf(0.01),
      }),
    )
    .max(8)
    .optional()
    .describe(
      'Все условия одновременно. Значение в рублях. Рост: delta gt 0, падение: delta lt 0.',
    ),
  orderBy: metric
    .optional()
    .describe(
      'Метрика сортировки. По умолчанию для товаров и операций используется первая метрика.',
    ),
  orderField: z
    .enum([...valueField.options, 'absoluteDelta'])
    .optional()
    .describe(
      'absoluteDelta — наибольший вклад в изменение по модулю. delta — подписанное изменение.',
    ),
  direction: z.enum(['asc', 'desc']).optional(),
  limit: z.int().min(1).max(30).optional(),
  offset: z
    .int()
    .min(0)
    .optional()
    .describe('Сколько строк пропустить. Для динамики отсчёт от последнего периода.'),
});
export const operationsQuery = z.object({
  ...period,
  article: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .optional()
    .describe('Точный артикул из запроса, включая регистр. Если не передан, вернутся все товары.'),
  metric: metric
    .optional()
    .describe('Показать только операции с ненулевой суммой по этому показателю.'),
  operation: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .optional()
    .describe('Точное название операции из отчёта. Для статьи расходов используй metric.'),
  limit: z.int().min(1).max(20).optional(),
  offset: z.int().min(0).optional(),
});

export const productSchema = z.object({
  ...netFields,
  profit: money.nullable().optional(),
  article: z.string(),
  quantity: z.int(),
  sales: money,
  expenses: money,
  payout: money,
});
export const productsSchema = z.object({
  from: z.string(),
  to: z.string(),
  rows: z.array(productSchema),
});
export const costSchema = z.object({
  article: z.string().trim().min(1).max(200),
  unitCost: z.int().min(0).max(2147483647).nullable(),
});
