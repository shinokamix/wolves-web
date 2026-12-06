import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const DEV_DATABASE_URL = 'postgres://wolves:wolves@localhost:5432/wolves';

export function createDatabase(databaseUrl?: string) {
  const url = databaseUrl ?? process.env.DATABASE_URL;
  if (!url && process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL is required in production');
  }
  const client = postgres(url ?? DEV_DATABASE_URL);
  const db = drizzle(client);
  return {
    db,
    close: () => client.end(),
  };
}

export type AppDb = ReturnType<typeof createDatabase>['db'];
