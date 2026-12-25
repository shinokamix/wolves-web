import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { verifyToken } from './wb-token.service.js';

const finance = 8192;
const readOnly = 1073741824;

function token(s: number) {
  const payload = { sid: 'seller-42', acc: 1, t: false, exp: 1893456000, s };
  return (
    'eyJhbGciOiJFUzI1NiJ9.' +
    Buffer.from(JSON.stringify(payload)).toString('base64url') +
    '.signature'
  );
}

beforeEach(() => {
  vi.stubGlobal('fetch', async () => Response.json({ TS: '2025-01-01T00:00:00Z', Status: 'OK' }));
  vi.useFakeTimers({ now: new Date('2025-01-01T00:00:00Z') });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each([
  ['write access', finance],
  ['no finance access', readOnly],
] as const)('rejects a WB token with %s even when ping succeeds', async (_, mask) => {
  await expect(verifyToken(token(mask), false)).rejects.toMatchObject({ status: 400 });
});

it('accepts a verified read-only finance token for its seller', async () => {
  await expect(verifyToken(token(finance | readOnly), false)).resolves.toMatchObject({
    sellerId: 'wb:seller-42',
  });
});

it('does not trust valid-looking claims when WB rejects the token', async () => {
  vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }));
  await expect(verifyToken(token(finance | readOnly), false)).rejects.toMatchObject({
    status: 400,
  });
});
