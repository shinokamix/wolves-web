import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { AppDb } from '../../core/db.js';
import { authTables } from './auth.tables.js';

const DEV_FALLBACK_SECRET = 'wolves-dev-only-secret-change-in-production-32ch';

function isCrossOriginHttps(baseURL: string, trustedOrigins: string[]): boolean {
  const apiUrl = new URL(baseURL);
  if (apiUrl.protocol !== 'https:') {
    return false;
  }
  return trustedOrigins.some((origin) => new URL(origin).origin !== apiUrl.origin);
}

export function createAuth(options: { db: AppDb; trustedOrigins: string[] }) {
  const isProd = process.env.NODE_ENV === 'production';
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret && isProd) {
    throw new Error('BETTER_AUTH_SECRET is required in production');
  }

  const baseURL = process.env.BETTER_AUTH_URL;
  if (!baseURL && isProd) {
    throw new Error('BETTER_AUTH_URL is required in production');
  }

  const resolvedBaseURL = baseURL ?? `http://localhost:${process.env.PORT || 8787}`;
  const crossOriginHttps = isCrossOriginHttps(resolvedBaseURL, options.trustedOrigins);

  return betterAuth({
    database: drizzleAdapter(options.db, {
      provider: 'pg',
      schema: authTables,
    }),
    baseURL: resolvedBaseURL,
    secret: secret ?? DEV_FALLBACK_SECRET,
    trustedOrigins: options.trustedOrigins,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    advanced: {
      trustedProxyHeaders: true,
      ...(crossOriginHttps
        ? {
            defaultCookieAttributes: {
              sameSite: 'none' as const,
              secure: true,
              partitioned: true,
            },
          }
        : {}),
    },
  });
}

export type AuthInstance = ReturnType<typeof createAuth>;
