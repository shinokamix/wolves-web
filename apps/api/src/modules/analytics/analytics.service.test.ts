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
