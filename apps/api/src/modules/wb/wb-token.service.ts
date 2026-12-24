import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { z } from '@hono/zod-openapi';
import { HttpError } from '../../core/http.js';

const FINANCE = 1 << 13;
const READ_ONLY = 1 << 30;
const claims = z.object({
  sid: z
    .string()
    .trim()
    .min(1)
    .transform((id) => `wb:${id}`),
  s: z.number().int().nonnegative(),
  exp: z.number().int().positive().max(8640000000000),
  acc: z.number().int(),
  t: z.boolean(),
});

function tokenKey() {
  const hex = process.env.WB_TOKEN_KEY;
  if (!hex || !/^[a-f0-9]{64}$/i.test(hex)) {
    throw new HttpError(503, 'Подключение к площадке временно недоступно. Повторите позже.');
  }
  return Buffer.from(hex, 'hex');
}

export function encryptToken(token: string, shopId: string, mock: boolean) {
  if (mock) return 'demo:' + crypto.randomUUID();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', tokenKey(), iv);
  cipher.setAAD(Buffer.from(shopId));
  const data = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
}

export function acceptsToken(encrypted: string, mock: boolean) {
  return encrypted.startsWith('demo:') === mock;
}

export function savedSeller(encrypted: string, shopId: string) {
  return encrypted.startsWith('demo:') ? 'demo' : tokenClaims(decryptToken(encrypted, shopId)).sid;
}

export function decryptToken(encrypted: string, shopId: string) {
  if (encrypted.startsWith('demo:')) return 'demo';
  const data = Buffer.from(encrypted, 'base64');
  const key = tokenKey();
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
    decipher.setAAD(Buffer.from(shopId));
    decipher.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    throw new HttpError(503, 'Не удалось прочитать сохранённый токен. Подключите его заново.');
  }
}

function tokenClaims(token: string) {
  const payload = /^[\w-]+\.([\w-]+)\.[\w-]+$/.exec(token)?.[1];
  let decoded: unknown;
  try {
    if (payload) decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw new HttpError(400, 'Скопируйте токен WB целиком.');
  }
  const parsed = claims.safeParse(decoded);
  if (!parsed.success) throw new HttpError(400, 'Проверьте формат токена WB.');
  return parsed.data;
}

export async function verifyToken(token: string, mock: boolean) {
  if (mock) return { sellerId: 'demo', expiresAt: new Date(Date.now() + 180 * 86400000) };
  const { acc, t, s, exp, sid } = tokenClaims(token);
  if (acc !== 1 || t) throw new HttpError(400, 'Создайте базовый токен WB для ручной интеграции.');
  if (!(s & READ_ONLY) || !(s & FINANCE)) {
    throw new HttpError(400, 'Нужен токен категории «Финансы» с доступом «Только чтение».');
  }
  const expiresAt = new Date(exp * 1000);
  if (expiresAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'Срок действия токена истёк. Создайте новый токен в кабинете WB.');
  }

  // Local claims are untrusted until WB accepts the signed token.
  const response = await fetch('https://finance-api.wildberries.ru/ping', {
    headers: { Authorization: token },
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (response?.status === 401 || response?.status === 403) {
    throw new HttpError(
      400,
      'WB отклонил токен. Проверьте доступ к финансам или создайте новый токен.',
    );
  }
  if (response?.status === 429)
    throw new HttpError(429, 'Слишком много проверок. Повторите через минуту.');
  if (response?.status !== 200)
    throw new HttpError(503, 'Не удалось связаться с WB. Повторите позже.');
  return { sellerId: sid, expiresAt };
}
