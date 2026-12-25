import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, type AppDeps } from './app.js';
import { shops } from './modules/shops/shops.tables.js';
import { turns, memories, requestLimits } from './modules/agent/agent.tables.js';
import { productCosts, shopTaxes } from './modules/analytics/products.tables.js';
import { encryptToken } from './modules/wb/index.js';

const stream = vi.hoisted(() => vi.fn());
vi.mock('gigachat', () => ({
  GigaChat: class {
    stream_readable = stream;
  },
}));

const now = new Date('2025-03-10T10:00:00Z');
beforeEach(() => {
  vi.useFakeTimers({ now, toFake: ['Date'] });
  vi.stubEnv('WB_TOKEN_KEY', 'ab'.repeat(32));
  vi.stubEnv('LLM_API_KEY', 'fixture');
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unexpected network request')));
  stream.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const shop = {
  id: 's1',
  userId: 'u1',
  wbTokenEncrypted: 'demo:fixture',
  wbTokenCheckedAt: now,
  wbTokenRejected: false,
  wbTokenExpiresAt: new Date('2025-04-01T00:00:00Z'),
  wbSellerId: 'demo',
};
const demo = { 'X-WB-Mock': 'true' };
const json = { 'Content-Type': 'application/json' };
const question = 'Какие продажи?';
const ask = { method: 'POST', headers: { ...json, ...demo }, body: JSON.stringify({ question }) };

// Model the database boundary with rows in the order returned by PostgreSQL.
function application({
  signedIn = true,
  shopRows = [shop],
  history = [],
  costs = [],
  taxes = [],
  conflict = false,
  limited = false,
}: {
  signedIn?: boolean;
  shopRows?: unknown[];
  history?: unknown[];
  costs?: unknown[];
  taxes?: unknown[];
  conflict?: boolean;
  limited?: boolean;
} = {}) {
  const tables = new Map<unknown, unknown[]>([
    [shops, shopRows],
    [turns, history],
    [memories, []],
    [productCosts, costs],
    [shopTaxes, taxes],
  ]);
  const db = {
    select: () => ({
      from: (table: unknown) => ({
        where: () => {
          const rows = tables.get(table) ?? [];
          const page = { limit: (n: number) => rows.slice(0, n) };
          return Object.assign([...rows], page, { orderBy: () => page });
        },
      }),
    }),
    update: () => ({
      set: () => ({ where: () => ({ returning: () => (conflict ? [] : [{ id: shop.id }]) }) }),
    }),
    insert: (table: unknown) => ({
      values: (values: object) => {
        const response = {
          returning: () =>
            table === requestLimits
              ? limited
                ? []
                : [{ requests: 1 }]
              : [{ ...values, id: 42, createdAt: now }],
        };
        return { ...response, onConflictDoUpdate: () => response };
      },
    }),
    transaction: (run: (tx: unknown) => unknown) => run(db),
  };
  const auth = {
    api: {
      getSession: async () =>
        signedIn ? { user: { id: 'u1', name: 'Test', email: 'u@example.org' } } : null,
    },
  };
  // Only the database and session methods used by the HTTP handlers exist in this fixture.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return createApp({ db, auth } as unknown as AppDeps);
}

it.each(['/api/shop', '/api/agent', '/api/analytics/overview'])(
  'requires a session for %s',
  async (path) => {
    const response = await application({ signedIn: false }).request(path);
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
  },
);

it('does not expose stored credentials or mark a demo connection as live', async () => {
  const response = await application().request('/api/shop');
  expect(await response.json()).toEqual({
    shop: {
      id: 's1',
      wbTokenCheckedAt: now.toISOString(),
      wbTokenExpiresAt: '2025-04-01T00:00:00.000Z',
      wbTokenRejected: true,
    },
  });
});

it('refuses to replace a linked seller with another account', async () => {
  const response = await application({ shopRows: [{ ...shop, wbSellerId: 'wb:other' }] }).request(
    '/api/shop/wb-token',
    { method: 'PUT', headers: { ...json, ...demo }, body: JSON.stringify({ token: 'demo' }) },
  );
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    error: expect.stringContaining('другого магазина'),
  });
});

it.each([
  ['POST', '/check'],
  ['DELETE', ''],
])('reports a concurrent connection change on %s', async (method, suffix) => {
  const response = await application({ conflict: true }).request('/api/shop/wb-token' + suffix, {
    method,
    headers: { ...json, ...demo },
  });
  expect(response.status).toBe(409);
});

it('blocks analytics at the exact token expiry time', async () => {
  const response = await application({ shopRows: [{ ...shop, wbTokenExpiresAt: now }] }).request(
    '/api/analytics/products',
    { headers: demo },
  );
  expect(response.status).toBe(400);
});

it('rejects fractional kopecks with a field-specific validation error', async () => {
  const response = await application().request('/api/analytics/products/costs', {
    method: 'PUT',
    headers: json,
    body: JSON.stringify({ article: 'A', unitCost: 1.5 }),
  });
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ details: [expect.stringContaining('unitCost')] });
});

function report() {
  const row = {
    reportId: 15,
    rrdId: 1,
    dateFrom: '2025-03-09',
    dateTo: '2025-03-09',
    currency: 'RUB',
    vendorCode: 'A',
    sellerOperName: 'Продажа',
    quantity: 2,
    retailAmount: 200,
    forPay: 160,
    deliveryService: 0,
    paidStorage: 0,
    paidAcceptance: 0,
    penalty: 0,
    deduction: 0,
    additionalPayment: 0,
  };
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const { rrdId } = await new Request(input, init).json();
    return rrdId === 0
      ? Response.json([
          row,
          {
            ...row,
            rrdId: 2,
            sellerOperName: 'Логистика',
            quantity: 0,
            retailAmount: 0,
            forPay: 0,
            deliveryService: 9.75,
          },
        ])
      : new Response(null, { status: 204 });
  });
  return application({
    shopRows: [{ ...shop, wbTokenEncrypted: encryptToken('fixture', 's1', false) }],
    costs: [{ article: 'A', unitCost: 5000 }],
    taxes: [{ shopId: 's1', settings: { mode: 'income', rate: 6, vat: 5 } }],
  });
}

it('reconciles article earnings and the overview including unit costs', async () => {
  const app = report();
  const overview = await app.request('/api/analytics/overview?profit=true&period=7d');
  expect(await overview.json()).toMatchObject({
    current: { start: '2025-03-03', end: '2025-03-09', totals: { profit: 5025, payout: 15025 } },
    costCoverage: { total: 1, filled: 1 },
  });
  const products = await app.request('/api/analytics/products');
  expect(await products.json()).toMatchObject({
    rows: [{ article: 'A', quantity: 2, sales: 20000, expenses: 4975, payout: 15025 }],
  });
});

it('keeps the full category total beyond the last expense page', async () => {
  const response = await report().request('/api/analytics/expenses?category=logistics&offset=1');
  expect(await response.json()).toMatchObject({ total: 1, totalKopecks: 975, operations: [] });
});

it('shows earlier answers first and reconstructs the start time of legacy turns', async () => {
  const history = [
    { id: 2, data: { question, answer: 'Новый', createdAt: 100 }, createdAt: now },
    { id: 1, data: { question, answer: 'Старый', durationMs: 350 }, createdAt: now },
  ];
  const response = await application({ history }).request('/api/agent');
  expect(await response.json()).toMatchObject({
    turns: [
      { id: 1, answer: 'Старый', createdAt: now.getTime() - 350 },
      { id: 2, createdAt: 100 },
    ],
  });
});

it('returns a request limit before starting an answer stream', async () => {
  const response = await application({ limited: true }).request('/api/agent', {
    ...ask,
    headers: { ...ask.headers, Accept: 'text/x-ndjson' },
  });
  expect(response.status).toBe(429);
  expect(await response.json()).toMatchObject({ error: expect.stringContaining('вопросов') });
});

function completion(...parts: object[]) {
  stream.mockImplementationOnce(() => {
    const events = new EventEmitter();
    setImmediate(() => {
      parts.forEach((delta, i) =>
        events.emit('chunk', {
          choices: [
            {
              delta,
              finish_reason:
                i === parts.length - 1
                  ? 'function_call' in delta
                    ? 'function_call'
                    : 'stop'
                  : null,
            },
          ],
        }),
      );
      events.emit('end');
    });
    return events;
  });
}

it('streams analysis progress and saves the assembled reply after a tool call', async () => {
  completion({
    function_call: { name: 'get_overview', arguments: { period: '7d' } },
    functions_state_id: 'state',
  });
  completion({ content: 'За неделю ' }, { content: 'есть продажи.' });
  const response = await application().request('/api/agent', {
    ...ask,
    headers: { ...ask.headers, Accept: 'text/x-ndjson' },
  });
  expect(response.headers.get('Content-Type')).toContain('text/x-ndjson');
  const events = (await response.text())
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  expect(events).toMatchObject([
    { status: 'Изучаю показатели…' },
    { turn: { id: 42, question, answer: 'За неделю есть продажи.' } },
  ]);
});

it('recovers from leaked tool markup without showing it in the answer', async () => {
  completion({ content: '<tool_call>get_balance</tool_call>' });
  completion({ content: 'Баланс пока недоступен.' });
  const response = await application().request('/api/agent', ask);
  expect(await response.json()).toMatchObject({ answer: 'Баланс пока недоступен.' });
});

it.each([
  [{ response: { status: 429 } }, 429, 'лимит'],
  [{ code: 'ETIMEDOUT' }, 503, 'вовремя'],
  [{ response: { status: 500 } }, 503, 'недоступен'],
] as const)(
  'translates provider failure %j into a user-facing error',
  async (error, status, reason) => {
    stream.mockRejectedValue(error);
    const response = await application().request('/api/agent', ask);
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining(reason) });
  },
);

it('keeps existing overview and article contracts without the tax opt-in even with saved settings', async () => {
  const app = report();
  const overview = await (await app.request('/api/analytics/overview?profit=true')).json();
  expect(overview.current.totals).toEqual({
    sales: 20000,
    payout: 15025,
    profit: 5025,
    withheld: 4975,
    returns: 0,
    orders: null,
    unclassifiedCount: 0,
  });
  const products = await (await app.request('/api/analytics/products')).json();
  expect(products.rows).toEqual([
    { article: 'A', quantity: 2, sales: 20000, expenses: 4975, payout: 15025 },
  ]);
});

it('sends the displayed net values to the analyst for the shop and article', async () => {
  const app = report();
  const overview = await (await app.request('/api/analytics/overview?tax=true')).json();
  const products = await (await app.request('/api/analytics/products?tax=true')).json();
  // VAT 9.52 + income tax 11.43. 150.25 payout less 100 cost and 20.95 tax.
  const expected = { tax: 2095, profit: 2930, margin: 14.65 };
  expect(overview.current.totals).toMatchObject(expected);
  expect(products.rows).toMatchObject([expected]);
  completion({ function_call: { name: 'get_overview', arguments: {} } });
  completion({ function_call: { name: 'get_overview', arguments: { article: 'A' } } });
  completion({ content: 'Готово.' });
  const response = await app.request('/api/agent', {
    method: 'POST',
    headers: json,
    body: JSON.stringify({ question, tax: true }),
  });
  expect(response.status).toBe(200);
  const messages = stream.mock.calls.at(-1)?.[0].messages;
  const results = messages
    .filter((m: { role: string }) => m.role === 'function')
    .map((m: { content: string }) => JSON.parse(m.content));
  const net = {
    settings: { mode: 'income', rate: 6, vat: 5 },
    tax: 20.95,
    profit: 29.3,
    margin: 14.65,
  };
  expect(results).toMatchObject([net, { ...net, article: 'A' }]);
});

it('rejects unsupported VAT rates before saving a shop preference', async () => {
  const result = await application().request('/api/analytics/tax', {
    method: 'PUT',
    headers: json,
    body: JSON.stringify({ mode: 'income', rate: 6, vat: 6 }),
  });
  expect(result.status).toBe(400);
});
