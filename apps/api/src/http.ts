import type { HttpBindings } from '@hono/node-server';
import type { ErrorHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export type ApiEnv = {
  Bindings: HttpBindings;
};

export class HttpError extends Error {
  constructor(
    public status: ContentfulStatusCode,
    message: string,
  ) {
    super(message);
  }
}

export const onError: ErrorHandler<ApiEnv> = (error, context) => {
  if (error instanceof HttpError) {
    return context.json({ error: error.message }, error.status);
  }
  console.error(error);
  return context.json({ error: 'Internal server error' }, 500);
};
