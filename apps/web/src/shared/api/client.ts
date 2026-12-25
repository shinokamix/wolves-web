import createClient from 'openapi-fetch';
import { apiBase, isFeatureEnabled } from '@/shared/config';
import { requestError } from '../lib/request-error';
import type { paths } from './schema';

export const api = createClient<paths>({
  baseUrl: apiBase(),
  credentials: 'include',
});

api.use({
  onRequest({ request }) {
    if (isFeatureEnabled('wb-mock')) request.headers.set('X-WB-Mock', 'true');
  },
  onError({ error, request }) {
    if (request.signal.aborted) return;
    if (error instanceof TypeError) throw requestError(0);
  },
  async onResponse({ response }) {
    if (response.ok) return;
    const body = await response.json().catch(() => null);
    throw requestError(response.status, body?.details?.[0] ?? body?.error);
  },
});
