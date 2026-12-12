import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { createDatabase } from './core/db.js';
import { runSync } from './modules/reports/index.js';

if (!process.env.WB_TOKEN_KEY && process.env.NODE_ENV !== 'production') {
  const path = new URL('../.env.wb-key', import.meta.url);
  if (!existsSync(path)) {
    writeFileSync(path, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' });
  }
  process.env.WB_TOKEN_KEY = readFileSync(path, 'utf8').trim();
}
if (!/^[a-f0-9]{64}$/i.test(process.env.WB_TOKEN_KEY ?? '')) {
  throw new Error('WB_TOKEN_KEY must contain 32 hex-encoded bytes');
}

const port = Number(process.env.PORT || 8787);
const { db, close: closeDb } = createDatabase();
const app = createApp({ db });
const syncTimer = setInterval(() => {
  void runSync(db, fetch).catch(() => console.error('Failed to resume WB sync'));
}, 15000);

const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`API: http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    clearInterval(syncTimer);
    server.close(() => {
      void closeDb().finally(() => process.exit(0));
    });
  });
}
