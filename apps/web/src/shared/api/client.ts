import createClient from 'openapi-fetch';
import { apiBase, isFeatureEnabled } from '@/shared/config';
import type { paths } from './schema';

export const api = createClient<paths>({
  baseUrl: apiBase(),
  credentials: 'include',
});

api.use({
  onRequest({ request }) {
    if (isFeatureEnabled('wb-mock')) request.headers.set('X-WB-Mock', 'true');
  },
});
