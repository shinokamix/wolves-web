import { createRoute, z } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { csrf } from 'hono/csrf';
import { createRouter, onError } from './core/http.js';

export const OPENAPI_DOC = {
  openapi: '3.1.0',
  info: {
    title: 'wolves-web API',
    version: '0.1.0',
  },
} as const;

const healthRoute = createRoute({
  method: 'get',
  path: '/health',
  responses: {
    200: {
      description: 'API health status',
      content: {
        'application/json': {
          schema: z.object({ ok: z.boolean() }),
        },
      },
    },
  },
});

export function createApp() {
  const app = createRouter({ strict: false });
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

  app.openapi(healthRoute, (context) => context.json({ ok: true }, 200));
  app.doc31('/openapi.json', OPENAPI_DOC);

  app.notFound((context) => context.json({ error: 'Not found' }, 404));
  app.onError(onError);
  return app;
}
