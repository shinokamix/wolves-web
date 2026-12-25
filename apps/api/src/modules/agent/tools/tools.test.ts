import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { StructuredToolInterface } from '@langchain/core/tools';
import { createAnalytics } from '../../analytics/index.js';
import type { WbClient } from '../../wb/index.js';
import type { ChartData } from '../agent.schema.js';
import { analyticsTools } from './analytics.js';
import { marketplaceTools } from './marketplace.js';
import { chartTool, type ChartSource } from './chart.js';
import { memoryTools } from './memory.js';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2025-01-04T12:00:00Z'), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

function invoke(tools: StructuredToolInterface[], name: string, input: Record<string, unknown>) {
  const selected = tools.find((t) => t.name === name);
  if (!selected) throw new Error('Missing tool ' + name);
  return selected.invoke(input).then((value: string) => JSON.parse(value) as unknown);
}

const range = { from: '2025-01-01', to: '2025-01-03' };
const wb: WbClient = {
  getFinancialOperations: async () =>
    ['2025-01-01', '2025-01-03'].map((date, i) => ({
      reportId: '1',
      rrdId: String(i + 1),
      dateFrom: date,
      dateTo: date,
      currency: 'RUB',
      sellerOperName: 'Продажа',
      quantity: 1,
      vendorCode: 'A',
      retailAmount: i ? '100.20' : '100.10',
      forPay: 80,
      deliveryService: 2.25,
      paidStorage: 0,
      paidAcceptance: 0,
      penalty: 0,
      deduction: 0,
      additionalPayment: 0,
    })),
  getStocks: async () => [
    { article: 'A', warehouses: { Москва: 3, Омск: 5 } },
    { article: 'B', warehouses: { Москва: 7, Омск: 0 } },
  ],
};

it('fills gaps in a financial chart without rounding daily amounts to whole rubles', async () => {
  const source: ChartSource = {};
  const charts: ChartData[] = [];
  const tools = analyticsTools(createAnalytics(wb), source, range);
  await invoke(tools, 'query_metrics', { metrics: ['sales'], groupBy: 'period' });
  await chartTool(charts, source, wb).invoke({ type: 'line', metric: 'sales' });
  expect(charts).toMatchObject([
    {
      value: 200.3,
      unit: '₽',
      points: [
        { label: '2025-01-01', value: 100.1 },
        { label: '2025-01-02', value: 0 },
        { label: '2025-01-03', value: 100.2 },
      ],
    },
  ]);
});

it('warns about a partial selection and refuses to chart it as a full series', async () => {
  const source: ChartSource = {};
  const tools = analyticsTools(createAnalytics(wb), source);
  const page = await invoke(tools, 'query_metrics', {
    metrics: ['sales'],
    groupBy: 'period',
    period: 'range',
    ...range,
    limit: 1,
  });
  expect(page).toMatchObject({
    totalRows: 2,
    warnings: [expect.stringContaining('часть выборки')],
  });
  const result = await chartTool([], source, wb).invoke({ type: 'line', metric: 'sales' });
  expect(JSON.parse(result)).toMatchObject({ rendered: false });
});

it('drills into logistics in rubles with newest matching operations first', async () => {
  const tools = analyticsTools(createAnalytics(wb));
  const result = await invoke(tools, 'get_operations', {
    period: '7d',
    article: 'A',
    operation: 'Продажа',
    metric: 'logistics',
    limit: 1,
  });
  expect(result).toMatchObject({
    unit: 'RUB',
    total: 2,
    rows: [{ date: '2025-01-03', amounts: { logistics: 2.25, payout: 77.75 } }],
  });
});

it('aggregates stock across articles in pieces per warehouse', async () => {
  const source: ChartSource = {};
  const charts: ChartData[] = [];
  await invoke(marketplaceTools(wb, source), 'get_stocks', {});
  await chartTool(charts, source, wb).invoke({ type: 'bar', metric: 'stocks' });
  expect(charts).toMatchObject([
    {
      unit: 'шт.',
      value: 15,
      points: [
        { label: 'Москва', value: 10 },
        { label: 'Омск', value: 5 },
      ],
    },
  ]);
});

it('requires an unambiguous memory edit and preserves other facts', async () => {
  const memory = memoryTools('Цена A: 10\nЦена B: 20');
  expect(await invoke(memory.tools, 'delete_fact', { fact: 'Цена' })).toMatchObject({
    error: expect.stringContaining('несколько'),
  });
  await invoke(memory.tools, 'update_fact', { old: 'цена B', next: 'Цена B: 25' });
  await invoke(memory.tools, 'add_fact', { fact: 'Цена A: 10' });
  expect(memory.content()).toBe('Цена A: 10\nЦена B: 25');
});
