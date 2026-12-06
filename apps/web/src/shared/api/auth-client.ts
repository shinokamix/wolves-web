import { createAuthClient } from 'better-auth/react';
import { apiBase } from '@/shared/config';

export const authClient = createAuthClient({
  baseURL: apiBase(),
  fetchOptions: {
    credentials: 'include',
  },
});
