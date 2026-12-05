import { getConfigValue } from '@brojs/cli';

export function apiBase() {
  return (getConfigValue('wolves-web.agent') || 'http://localhost:8787').replace(/\/$/, '');
}

export function apiUrl(path: string) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${apiBase()}/api${normalized.replace(/^\/api(?=\/|$)/, '')}`;
}

export function apiFetch(path: string, options: RequestInit = {}) {
  return fetch(apiUrl(path), { credentials: 'include', ...options });
}

export function request<T = unknown>(path: string, options?: RequestInit): Promise<T>;
export async function request(path: string, options: RequestInit = {}) {
  const response = await apiFetch(path, options);
  const text = await response.text();
  if (!response.ok) {
    let message = text || `Request failed (${response.status})`;
    try {
      const data = JSON.parse(text);
      message = data.details?.join(', ') || data.error || message;
    } catch {
      /* Plain-text response. */
    }
    throw new Error(message);
  }
  if (response.status === 204 || !text) {
    return undefined;
  }
  return JSON.parse(text);
}

export function jsonRequest<T = unknown>(
  path: string,
  body: unknown,
  method = 'POST',
  options: RequestInit = {},
) {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return request<T>(path, {
    ...options,
    method,
    headers,
    body: JSON.stringify(body),
  });
}
