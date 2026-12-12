import { createRoute, z } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { csrf } from 'hono/csrf';
import { createDatabase, type AppDb } from './core/db.js';
import { createRequireAuth, createRouter, onError } from './core/http.js';
import { createAuth, type AuthInstance } from './modules/auth/index.js';
import { createReportRoutes } from './modules/reports/index.js';
import { createShopRoutes } from './modules/shops/index.js';
import { createAgentRoutes } from './modules/agent/agent.routes.js';
import { createAnalyst } from './modules/agent/agent.service.js';

export type AppDeps = {
  db?: AppDb;
  auth?: AuthInstance;
  wbFetch?: typeof fetch;
  marketplaceFetch?: typeof fetch;
  analyst?: ReturnType<typeof createAnalyst>;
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

  let dbInstance: AppDb | undefined = deps.db;
  const getDb = () => {
    if (!dbInstance) {
      dbInstance = createDatabase().db;
    }
    return dbInstance;
  };

  let authInstance: AuthInstance | undefined =
    deps.auth ?? (deps.db ? createAuth({ db: deps.db, trustedOrigins: origins }) : undefined);

  const getAuth = () => {
    if (!authInstance) {
      authInstance = createAuth({ db: getDb(), trustedOrigins: origins });
    }
    return authInstance;
  };

  const requireAuth = createRequireAuth(async (headers) => {
    const session = await getAuth().api.getSession({ headers });
    if (!session?.user) {
      return null;
    }
    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
    };
  });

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

  app.use('/api/shop', requireAuth);
  app.use('/api/shop/*', requireAuth);
  app.route('/api/shop', createShopRoutes(getDb, deps.wbFetch ?? fetch));

  app.use('/api/reports', requireAuth);
  app.use('/api/reports/*', requireAuth);
  app.route(
    '/api/reports',
    createReportRoutes(getDb, deps.wbFetch ?? fetch, deps.marketplaceFetch ?? fetch),
  );

  app.use('/api/agent', requireAuth);
  app.use('/api/agent/*', requireAuth);
  app.route(
    '/api/agent',
    createAgentRoutes(getDb, deps.analyst === undefined ? createAnalyst() : deps.analyst),
  );

  app.doc31('/openapi.json', OPENAPI_DOC);

  app.notFound((context) => context.json({ error: 'Not found' }, 404));
  app.onError(onError);
  return app;
}
