import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AppDb } from '../../core/db.js';
import { createAuth } from './auth.service.js';

// Cookie attributes come from env and trusted origins; the adapter is unused here.
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const unusedDb = {} as unknown as AppDb;

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret-test-secret-test-secret');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function sessionCookieAttributes(baseURL: string, trustedOrigins: string[]) {
  vi.stubEnv('BETTER_AUTH_URL', baseURL);
  const auth = createAuth({ db: unusedDb, trustedOrigins });
  const context = await auth.$context;
  return context.authCookies.sessionToken.attributes;
}

it('sets SameSite=None, Secure, and Partitioned on cross-origin HTTPS session cookies', async () => {
  await expect(
    sessionCookieAttributes('https://api.example.com', ['https://ift-1.brojs.ru']),
  ).resolves.toMatchObject({
    sameSite: 'none',
    secure: true,
    partitioned: true,
  });
});

it('keeps default SameSite=Lax cookies for same-origin HTTPS', async () => {
  const attributes = await sessionCookieAttributes('https://app.example.com', [
    'https://app.example.com',
  ]);
  expect(attributes).toMatchObject({
    sameSite: 'lax',
    secure: true,
  });
  expect(attributes.partitioned).toBeUndefined();
});

it('keeps default cookies for local HTTP', async () => {
  const attributes = await sessionCookieAttributes('http://localhost:8787', [
    'http://localhost:8099',
  ]);
  expect(attributes).toMatchObject({
    sameSite: 'lax',
    secure: false,
  });
  expect(attributes.partitioned).toBeUndefined();
});
