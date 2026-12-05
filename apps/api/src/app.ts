import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { csrf } from 'hono/csrf';
import { onError, type ApiEnv } from './core/http.js';

export function createApp() {
  const app = new Hono<ApiEnv>({ strict: false });
  const origins = (process.env.FRONTEND_URL || 'http://localhost:8099/wolves-web')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => new URL(value).origin);

  app.use(
    cors({
      origin: origins,
      credentials: true,
      allowMethods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    }),
  );

  app.use(csrf({ origin: origins }));

  app.use(async (context, next) => {
    context.header('Cache-Control', 'no-store');
    await next();
  });

  app.get('/health', (context) => context.json({ ok: true }));

  app.notFound((context) => context.json({ error: 'Not found' }, 404));
  app.onError(onError);
  return app;
}
