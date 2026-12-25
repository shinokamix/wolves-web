import React from 'react';
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { createAppRouter } from './router';

// The auth client captures fetch on import. Install the network boundary before loading the router.
const transport = vi.hoisted(() =>
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected request')),
);
afterAll(() => {
  transport.mockRestore();
});
vi.mock('@brojs/cli', () => ({
  getFeatureValue: (_app: string, name: string) => ({ value: name !== 'tax-accounting' }),
  getNavigationValue: () => '/wolves-web',
  getConfigValue: () => 'http://localhost',
}));

const connected = {
  id: 'shop',
  wbTokenCheckedAt: '2025-01-01T00:00:00Z',
  wbTokenExpiresAt: '2025-12-31T00:00:00Z',
  wbTokenRejected: false,
};
const session = {
  user: { id: '1', name: 'Seller', email: 'seller@example.org' },
  session: { id: 's1', userId: '1', expiresAt: '2025-12-31T00:00:00Z' },
};
const products = {
  from: '2025-01-01',
  to: '2025-01-07',
  rows: [
    { article: 'Dress', quantity: 2, sales: 12000, expenses: 2000, payout: 10000 },
    { article: 'Hat', quantity: 1, sales: 8000, expenses: 3000, payout: 5000 },
  ],
};

type Routes = Record<string, (request: Request) => Response | Promise<Response>>;
function openPage(path: string, routes: Routes = {}) {
  const handlers: Routes = {
    'GET /api/auth/get-session': () => Response.json(session),
    'GET /api/shop': () => Response.json({ shop: connected }),
    'GET /api/agent': () => Response.json({ aiEnabled: true, turns: [] }),
    'GET /api/analytics/products': () => Response.json(products),
    'GET /api/analytics/products/costs': () => Response.json([{ article: 'Hat', unitCost: 6000 }]),
    ...routes,
  };
  transport.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const key = request.method + ' ' + new URL(request.url).pathname;
    const handle = handlers[key];
    if (!handle) throw new Error('Unexpected request: ' + key);
    return handle(request);
  });
  const router = createAppRouter();
  router.update({ history: createMemoryHistory({ initialEntries: ['/wolves-web' + path] }) });
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2025-01-08T12:00:00Z'), toFake: ['Date'] });
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('scrollTo', () => undefined);
});
afterEach(() => {
  cleanup();
  transport.mockClear();
  transport.mockRejectedValue(new Error('Unexpected request'));
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const question = 'Что с продажами?';
async function send() {
  const field = await screen.findByLabelText('Вопрос аналитику');
  fireEvent.change(field, { target: { value: question } });
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));
  return field;
}

it('reads a split UTF-8 answer after a status event and displays it once', async () => {
  openPage('/agent', {
    'POST /api/agent': async (req) => {
      const body = await req.json();
      const bytes = new TextEncoder().encode(
        '{"status":"Проверяю"}\n' +
          JSON.stringify({ turn: { id: 5, question: body.question, answer: 'Продажи выросли' } }),
      );
      // Split inside a two-byte Cyrillic character.
      const split = bytes.lastIndexOf(0xd0) + 1;
      return new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(bytes.slice(0, split));
            controller.enqueue(bytes.slice(split));
            controller.close();
          },
        }),
        { headers: { 'Content-Type': 'text/x-ndjson' } },
      );
    },
  });
  const field = await send();
  expect(await screen.findByText('Продажи выросли')).toBeTruthy();
  expect(within(screen.getByRole('log')).getAllByText(question)).toHaveLength(1);
  expect(field).toHaveProperty('value', '');
});

it.each([
  ['{"status":"Считаю"}\n', 'Соединение прервалось'],
  [
    '{"turn":{"id":1,"answer":"Да","question":"Что?","charts":[{"type":"bar","title":"A","points":[]}]}}',
    'некорректный ответ',
  ],
  ['{"error":"Превышен лимит вопросов"}', 'Превышен лимит'],
])('restores the draft after stream failure: %s', async (body, message) => {
  openPage('/agent', {
    'POST /api/agent': () => new Response(body, { headers: { 'Content-Type': 'text/x-ndjson' } }),
  });
  const field = await send();
  expect((await screen.findByRole('alert')).textContent).toContain(message);
  expect(field).toHaveProperty('value', question);
});

it('converts a decimal cost to kopecks and recalculates profit for both units', async () => {
  openPage('/products', {
    'PUT /api/analytics/products/costs': async (req) => {
      const cost = await req.json();
      return cost.article === 'Dress' && cost.unitCost === 3025
        ? Response.json(cost)
        : Response.json({ error: 'Неверная стоимость' }, { status: 400 });
    },
  });
  const field = await screen.findByLabelText(/Себестоимость Dress/);
  fireEvent.focus(field);
  fireEvent.change(field, { target: { value: '30,25' } });
  fireEvent.blur(field);
  expect(await screen.findByText('39,50 ₽')).toBeTruthy();
  expect(screen.getByText('−10 ₽')).toBeTruthy();
});

it('distinguishes missing costs from losses and combines filters with search', async () => {
  openPage('/products');
  await screen.findByText('Dress');
  fireEvent.click(screen.getByRole('button', { name: 'Убыточные' }));
  await waitFor(() => expect(screen.queryByText('Dress')).toBeNull());
  expect(screen.getByText('Hat')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Без себестоимости' }));
  await screen.findByText('Dress');
  expect(screen.queryByText('Hat')).toBeNull();
  fireEvent.change(screen.getByLabelText('Поиск по артикулу'), { target: { value: 'hat' } });
  expect(screen.getByText('По этим условиям товаров нет.')).toBeTruthy();
});

it('recovers an unsaved cost after a server error without changing profit', async () => {
  openPage('/products', {
    'PUT /api/analytics/products/costs': () =>
      Response.json({ error: 'Недоступно' }, { status: 503 }),
  });
  const field = await screen.findByLabelText(/Себестоимость Hat/);
  fireEvent.focus(field);
  fireEvent.change(field, { target: { value: '20' } });
  fireEvent.blur(field);
  await screen.findByText('Не сохранено');
  expect(screen.getByText('−10 ₽')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Отменить' }));
  expect(field).toHaveProperty('value', '60\u00a0₽');
});

it('shows an account-neutral error after a rejected login', async () => {
  openPage('/login', {
    'GET /api/auth/get-session': () => Response.json(null),
    'POST /api/auth/sign-in/email': () =>
      Response.json({ code: 'USER_NOT_FOUND', message: 'User not found' }, { status: 401 }),
  });
  fireEvent.change(await screen.findByPlaceholderText('seller@brand.ru'), {
    target: { value: 'seller@example.org' },
  });
  fireEvent.change(screen.getByPlaceholderText('Ваш пароль'), {
    target: { value: 'example-pass' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Войти' }));
  expect(await screen.findByText('Неверный email или пароль')).toBeTruthy();
});

it('rejects short passwords during registration', async () => {
  openPage('/register', { 'GET /api/auth/get-session': () => Response.json(null) });
  fireEvent.change(await screen.findByPlaceholderText('seller@brand.ru'), {
    target: { value: 'seller@example.org' },
  });
  fireEvent.change(screen.getByPlaceholderText('Минимум 8 символов'), {
    target: { value: 'short' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
  expect(await screen.findByText('Минимум 8 символов (сейчас 5)')).toBeTruthy();
});

it('creates a missing shop and opens chat after connecting WB without reloading', async () => {
  let linked = false;
  openPage('/agent', {
    'GET /api/shop': () => Response.json({ shop: linked ? connected : null }),
    'PUT /api/shop': () =>
      Response.json({ shop: { ...connected, wbTokenCheckedAt: null, wbTokenExpiresAt: null } }),
    'PUT /api/shop/wb-token': async (request) => {
      const body = await request.json();
      linked = body.token === 'fixture';
      return new Response(null, { status: linked ? 204 : 400 });
    },
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Подключить' }));
  const dialog = within(await screen.findByRole('dialog'));
  fireEvent.change(dialog.getByPlaceholderText('Вставьте токен WB'), {
    target: { value: '  fixture  ' },
  });
  fireEvent.click(dialog.getByRole('button', { name: 'Подключить' }));
  expect(await screen.findByLabelText('Вопрос аналитику')).toBeTruthy();
});

it('shows a localized WB failure and recovers when the overview is retried', async () => {
  let available = false;
  const totals = {
    sales: 0,
    payout: 0,
    profit: 0,
    withheld: 0,
    returns: 0,
    orders: null,
    unclassifiedCount: 0,
  };
  openPage('/overview', {
    'GET /api/analytics/overview': () =>
      available
        ? Response.json({
            current: {
              start: products.from,
              end: products.to,
              totals,
              trend: Array.from({ length: 7 }, (_, i) => {
                const date = '2025-01-0' + (i + 1);
                return { start: date, end: date, totals };
              }),
            },
            expenses: {
              commission: 0,
              logistics: 0,
              storage: 0,
              acceptance: 0,
              penalties: 0,
              deductions: 0,
              adjustments: 0,
              unclassified: 0,
            },
            costCoverage: { total: 0, filled: 0, missingArticle: false },
            topProducts: [],
            hasData: false,
            updatedAt: '2025-01-08T12:00:00Z',
          })
        : Response.json({ error: 'WB вернул некорректные операции.' }, { status: 502 }),
  });
  await screen.findByText('WB вернул некорректные операции.');
  available = true;
  fireEvent.click(screen.getByRole('button', { name: /Повторить/ }));
  expect(await screen.findByText('За этот период нет операций.')).toBeTruthy();
});
