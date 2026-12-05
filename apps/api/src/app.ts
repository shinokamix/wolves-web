import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { onError, type ApiEnv } from './http.js';

export function createApp() {
  const app = new Hono<ApiEnv>({ strict: false });
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:8099/wolves-web').replace(
    /\/$/,
    '',
  );
  const origin = new URL(frontendUrl).origin;

  app.use(
    cors({
      origin: () => origin,
      credentials: true,
      allowMethods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    }),
  );

  app.use(async (context, next) => {
    const requestOrigin = context.req.header('Origin');
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(context.req.method) &&
      requestOrigin &&
      requestOrigin !== origin
    ) {
      return context.json({ error: 'Origin not allowed' }, 403);
    }
    context.header('Cache-Control', 'no-store');
    return await next();
  });

  app.get('/health', (context) => context.json({ ok: true }));

  app.notFound((context) => context.json({ error: 'Not found' }, 404));
  app.onError(onError);
  return app;
}
