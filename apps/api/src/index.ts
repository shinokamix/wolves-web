import 'dotenv/config';
import { serve } from '@hono/node-server';
import { createApp } from './app.js';

const port = Number(process.env.PORT || 8787);
const server = serve({ fetch: createApp().fetch, port }, () => {
  console.log(`API: http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
