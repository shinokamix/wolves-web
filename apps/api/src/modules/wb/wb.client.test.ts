import { afterEach, expect, it, vi } from 'vitest';
import { createWbClient } from './wb.client.js';

const period = { from: '2025-01-01', to: '2025-01-01' };

function page(id: string) {
  // WB sends a JSON number. Converting to JS number here would already lose precision.
  return new Response(`[{
    "reportId": 15, "rrdId": ${id}, "dateFrom": "2025-01-01", "dateTo": "2025-01-01",
    "currency": "RUB", "sellerOperName": "Продажа", "quantity": 1,
    "retailAmount": 100, "forPay": 80, "deliveryService": 0, "paidStorage": 0,
    "paidAcceptance": 0, "penalty": 0, "deduction": 0, "additionalPayment": 0
  }]`);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('continues from the exact numeric WB cursor beyond safe integer precision', async () => {
  const cursors = ['0', '9007199254740992', '9007199254740993'];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const body = await new Request(input, init).text();
    const cursor = /"rrdId"\s*:\s*(\d+)\s*[,}]/.exec(body)?.[1];
    if (!cursor || cursor !== cursors.shift()) return new Response(null, { status: 400 });
    return cursors[0] ? page(cursors[0]) : new Response(null, { status: 204 });
  });
  const wb = createWbClient('token', new AbortController().signal, false);
  const rows = await wb.getFinancialOperations(period);
  expect(rows.map((row) => row.rrdId)).toEqual(['9007199254740992', '9007199254740993']);
});

it('rejects a repeated page instead of double counting its sales', async () => {
  const pages = [page('42'), page('42')];
  vi.stubGlobal('fetch', async () => pages.shift() ?? new Response(null, { status: 204 }));
  const wb = createWbClient('token', new AbortController().signal, false);
  await expect(wb.getFinancialOperations(period)).rejects.toMatchObject({ status: 502 });
});

it('reports truncated WB JSON as a bad gateway response', async () => {
  vi.stubGlobal('fetch', async () => new Response('[{"reportId":15,"rrdId":'));
  const wb = createWbClient('token', new AbortController().signal, false);
  await expect(wb.getFinancialOperations(period)).rejects.toMatchObject({ status: 502 });
});
