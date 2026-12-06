import 'dotenv/config';
import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { createDatabase } from './core/db.js';

const port = Number(process.env.PORT || 8787);
const { db, close: closeDb } = createDatabase();
const app = createApp({ db });

const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`API: http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      void closeDb().finally(() => process.exit(0));
    });
  });
}
