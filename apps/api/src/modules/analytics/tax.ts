import { z } from '@hono/zod-openapi';

export const taxSettings = z.object({
  mode: z.enum(['none', 'income', 'income-expenses']),
  rate: z.number().min(0).max(100).multipleOf(0.01),
  vat: z.union([z.literal(0), z.literal(5), z.literal(7)]),
});
export type TaxSettings = z.infer<typeof taxSettings>;

// Round each tax once per reporting scope, without floating-point money products.
function share(base: number, numerator: number, denominator: number) {
  if (base <= 0) return 0;
  return Number(
    (BigInt(base) * BigInt(numerator) + BigInt(Math.floor(denominator / 2))) / BigInt(denominator),
  );
}

export function netResult(
  sales: number,
  payout: number,
  cost: number | null,
  settings: TaxSettings,
) {
  const vat = share(sales, settings.vat, 100 + settings.vat);
  const beforeTax = cost === null ? null : payout - cost;
  const base =
    settings.mode === 'income-expenses' ? beforeTax : settings.mode === 'income' ? sales : 0;
  const tax =
    base === null ? null : vat + share(base - vat, Math.round(settings.rate * 100), 10000);
  const profit = beforeTax === null || tax === null ? null : beforeTax - tax;
  const margin =
    profit === null || sales <= 0
      ? null
      : (Math.sign(profit) * share(Math.abs(profit), 10000, sales)) / 100;
  return { tax, profit, margin };
}
