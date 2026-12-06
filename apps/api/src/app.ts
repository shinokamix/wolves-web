import { createRoute, z } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { csrf } from 'hono/csrf';
import { createDatabase, type AppDb } from './core/db.js';
import { createRouter, onError } from './core/http.js';
import { createAuth, type AuthInstance } from './modules/auth/index.js';

export type AppDeps = {
  db?: AppDb;
  auth?: AuthInstance;
};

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

export function createApp(deps: AppDeps = {}) {
  const app = createRouter({ strict: false });
  const origins = (process.env.FRONTEND_URL || 'http://localhost:8099/wolves-web')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => new URL(value).origin);

  let authInstance: AuthInstance | undefined =
    deps.auth ?? (deps.db ? createAuth({ db: deps.db, trustedOrigins: origins }) : undefined);

  const getAuth = () => {
    if (!authInstance) {
      authInstance = createAuth({ db: createDatabase().db, trustedOrigins: origins });
    }
    return authInstance;
  };

  app.use(
    cors({
      origin: origins,
      credentials: true,
      allowMethods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
      allowHeaders: ['Content-Type'],
    }),
  );

  app.use(csrf({ origin: origins }));

  app.use(async (context, next) => {
    context.header('Cache-Control', 'no-store');
    await next();
  });

  app.openapi(healthRoute, (context) => context.json({ ok: true }, 200));
  app.on(['GET', 'POST'], '/api/auth/*', (context) => getAuth().handler(context.req.raw));
  app.doc31('/openapi.json', OPENAPI_DOC);

  app.notFound((context) => context.json({ error: 'Not found' }, 404));
  app.onError(onError);
  return app;
}
