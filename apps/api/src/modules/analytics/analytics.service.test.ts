import { afterEach, expect, it, vi } from 'vitest';
import type { FinanceRow } from '../wb/index.js';
import { createAnalytics, dates } from './analytics.service.js';

afterEach(() => {
  vi.useRealTimers();
});

it('closes the reporting week exactly at Monday midnight in Moscow', () => {
  vi.useFakeTimers({ now: new Date('2024-03-03T20:59:59.999Z') });
  expect(dates({ period: 'latest' })).toEqual({ from: '2024-02-19', to: '2024-02-25' });
  vi.setSystemTime(new Date('2024-03-03T21:00:00Z'));
  expect(dates({ period: 'latest' })).toEqual({ from: '2024-02-26', to: '2024-03-03' });
});

const sale: FinanceRow = {
  reportId: '51',
  rrdId: '101',
  dateFrom: '2024-03-01',
  dateTo: '2024-03-01',
  currency: 'RUB',
  vendorCode: 'A',
  sellerOperName: 'Продажа',
  quantity: 2,
  retailAmount: '200.10',
  forPay: '160.08',
  deliveryService: 0,
  paidStorage: 0,
  paidAcceptance: 0,
  penalty: 0,
  deduction: 0,
  additionalPayment: 0,
};

it('reverses commission and unit cost on a return but still charges return delivery', async () => {
  vi.useFakeTimers({ now: new Date('2024-03-04T12:00:00Z') });
  const analytics = createAnalytics({
    getFinancialOperations: async () => [
      sale,
      {
        ...sale,
        rrdId: '102',
        sellerOperName: 'Возврат',
        quantity: 1,
        retailAmount: '100.05',
        forPay: '80.04',
        deliveryService: '10.02',
      },
    ],
  });
  const { current } = await analytics.overview('7d', new Map([['A', 5000]]));
  // One unit kept: 80.04 payable less 10.02 delivery and 50.00 cost.
  expect(current.totals).toMatchObject({
    sales: 10005,
    returns: 10005,
    payout: 7002,
    profit: 2002,
  });
});

it('credits lost goods compensation without inflating sales', async () => {
  vi.useFakeTimers({ now: new Date('2024-03-04T12:00:00Z') });
  const analytics = createAnalytics({
    getFinancialOperations: async () => [
      {
        ...sale,
        sellerOperName: 'Оплата потерянного товара',
        quantity: 0,
        retailAmount: 0,
        forPay: '45.67',
      },
    ],
  });
  const { current } = await analytics.overview('7d');
  expect(current.totals).toMatchObject({ sales: 0, payout: 4567 });
});

it('ranks lost sales by absolute change and keeps filter-only amounts private', async () => {
  vi.useFakeTimers({ now: new Date('2024-03-05T12:00:00Z') });
  const analytics = createAnalytics({
    getFinancialOperations: async () => [
      { ...sale, rrDate: '2024-02-29' },
      { ...sale, rrdId: '102', vendorCode: 'B', retailAmount: 12, forPay: 9 },
      { ...sale, rrdId: '103', vendorCode: 'C', retailAmount: 30, forPay: 10.01 },
    ],
  });
  const result = await analytics.query({
    period: 'range',
    from: '2024-03-01',
    to: '2024-03-01',
    groupBy: 'article',
    metrics: ['sales'],
    orderField: 'absoluteDelta',
    filters: [{ field: 'current', metric: 'payout', op: 'lt', value: 10.01 }],
  });
  expect(result.previous).toEqual({ from: '2024-02-29', to: '2024-02-29' });
  expect(result.rows).toEqual([
    {
      label: 'A',
      previous: { sales: 20010 },
      current: { sales: 0 },
      delta: { sales: -20010 },
      changePercent: { sales: -100 },
    },
    {
      label: 'B',
      previous: { sales: 0 },
      current: { sales: 1200 },
      delta: { sales: 1200 },
      changePercent: {},
    },
  ]);
});

it('pages backwards from the latest trading day but returns chronological points', async () => {
  vi.useFakeTimers({ now: new Date('2024-03-06T12:00:00Z') });
  const analytics = createAnalytics({
    getFinancialOperations: async () =>
      [1, 2, 3, 4, 5].map((n) => ({ ...sale, rrdId: String(n), rrDate: '2024-03-0' + n })),
  });
  const result = await analytics.query({
    period: '7d',
    groupBy: 'period',
    metrics: ['sales'],
    offset: 1,
    limit: 2,
  });
  expect(result.rows.map((row) => row.label)).toEqual(['2024-03-03', '2024-03-04']);
});

it('withholds profit for missing purchase prices but accepts an explicit zero cost', async () => {
  vi.useFakeTimers({ now: new Date('2024-03-05T12:00:00Z') });
  const analytics = createAnalytics({
    getFinancialOperations: async () => [sale, { ...sale, rrdId: '102', vendorCode: 'B' }],
  });
  const costs = new Map([['A', 1000]]);
  const partial = await analytics.overview('7d', costs);
  expect(partial.current.totals.profit).toBeNull();
  expect(partial.costCoverage).toMatchObject({ total: 2, filled: 1 });
  costs.set('B', 0);
  expect((await analytics.overview('7d', costs)).current.totals.profit).toBe(30016);
});

it('nets returns before taxing the period instead of adding daily or article taxes', async () => {
  vi.useFakeTimers({ now: new Date('2024-03-05T12:00:00Z') });
  const analytics = createAnalytics(
    {
      getFinancialOperations: async () => [
        sale,
        {
          ...sale,
          rrdId: '102',
          rrDate: '2024-03-02',
          vendorCode: 'B',
          sellerOperName: 'Возврат',
          quantity: 1,
          retailAmount: 100.05,
          forPay: 80.04,
        },
      ],
    },
    {
      settings: { mode: 'income', rate: 6, vat: 0 },
      costs: new Map([
        ['A', 5000],
        ['B', 5000],
      ]),
    },
  );
  const { current } = await analytics.overview('7d');
  expect(current.totals).toMatchObject({ sales: 10005, payout: 8004, tax: 600, profit: 2404 });
  expect(current.trend.filter((day) => day.totals.sales)).toMatchObject([
    { totals: { tax: 1201 } },
    { totals: { tax: 0 } },
  ]);
  expect((await analytics.products('7d')).rows).toMatchObject([
    { article: 'A', tax: 1201, profit: 4807 },
    { article: 'B', tax: 0, profit: -3004, margin: null },
  ]);
});
