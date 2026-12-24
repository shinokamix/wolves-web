import createClient from 'openapi-fetch';
import { apiBase } from '@/shared/config';
import type { paths } from './schema';

export const api = createClient<paths>({
  baseUrl: apiBase(),
  credentials: 'include',
});
