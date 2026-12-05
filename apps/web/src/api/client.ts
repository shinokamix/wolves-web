import { getConfigValue } from '@brojs/cli';

export function apiBase() {
  return (getConfigValue('wolves-web.agent') || 'http://localhost:8787').replace(/\/$/, '');
}

export function apiUrl(path: string) {
  return `${apiBase()}/api${path.replace(/^\/api(?=\/|$)/, '')}`;
}

export function apiFetch(path: string, options: RequestInit = {}) {
  return fetch(apiUrl(path), { credentials: 'include', ...options });
}

export function request<T = unknown>(path: string, options?: RequestInit): Promise<T>;
export async function request(path: string, options: RequestInit = {}) {
  const response = await apiFetch(path, options);
  if (!response.ok) {
    const text = await response.text();
    let message = text || `Request failed (${response.status})`;
    try {
      const data = JSON.parse(text);
      message = data.details?.join(', ') || data.error || message;
    } catch {
      /* Plain-text response. */
    }
    throw new Error(message);
  }
  if (response.status === 204) {
    return undefined;
  }
  return response.json();
}

export function jsonRequest<T>(path: string, body: unknown, method = 'POST') {
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
