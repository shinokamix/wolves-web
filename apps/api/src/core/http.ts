import type { HttpBindings } from '@hono/node-server';
import { OpenAPIHono, z } from '@hono/zod-openapi';
import type { Context, ErrorHandler, MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
};

export type ApiEnv = {
  Bindings: HttpBindings;
  Variables: {
    user?: AuthUser;
  };
};

export const ErrorSchema = z.object({
  error: z.string(),
  details: z.array(z.string()).optional(),
});

export function createRouter(options?: { strict?: boolean }) {
  return new OpenAPIHono<ApiEnv>({
    ...options,
    defaultHook: (result, context) => {
      if (!result.success) {
        const details = result.error.issues.map((issue) =>
          issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
        );
        return context.json({ error: 'Validation failed', details }, 400);
      }
      return undefined;
    },
  });
}

export class HttpError extends Error {
  constructor(
    public status: ContentfulStatusCode,
    message: string,
  ) {
    super(message);
  }
}

export function createRequireAuth(
  resolveUser: (headers: Headers) => Promise<AuthUser | null>,
): MiddlewareHandler<ApiEnv> {
  return async (context, next) => {
    const user = await resolveUser(context.req.raw.headers);
    if (!user) {
      throw new HttpError(401, 'Требуется авторизация');
    }
    context.set('user', user);
    await next();
  };
}

export function getAuthUser(context: Context<ApiEnv>): AuthUser {
  const user = context.get('user');
  if (!user) {
    throw new HttpError(401, 'Требуется авторизация');
  }
  return user;
}

export const onError: ErrorHandler<ApiEnv> = (error, context) => {
  if (error instanceof HttpError) {
    return context.json({ error: error.message }, error.status);
  }
  if (error instanceof HTTPException) {
    return error.getResponse();
  }
  console.error(error);
  return context.json({ error: 'Internal server error' }, 500);
};
