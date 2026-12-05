import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, apiUrl, jsonRequest, request } from './client';

const config = vi.hoisted(() => ({ url: 'https://api.example.test' }));
vi.mock('@brojs/cli', () => ({ getConfigValue: () => config.url }));

beforeEach(() => {
  config.url = 'https://api.example.test';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('API client', () => {
  it('uses the configured backend without duplicating /api', () => {
    config.url = 'https://api.example.test/';
    expect(apiUrl('/api/items')).toBe('https://api.example.test/api/items');
    expect(apiUrl('/items')).toBe('https://api.example.test/api/items');
  });

  it('includes credentials for cross-origin API requests', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    await apiFetch('/items');
    expect(fetch).toHaveBeenCalledWith('https://api.example.test/api/items', {
      credentials: 'include',
    });
  });

  it('surfaces validation details from error responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: 'Validation failed',
            details: ['name is required'],
          }),
          { status: 400 },
        ),
      ),
    );
    await expect(request('/items')).rejects.toThrow('name is required');
  });

  it('handles an empty 204 response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(request('/items/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('serializes JSON request bodies', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"id":"1"}'));
    vi.stubGlobal('fetch', fetch);
    await jsonRequest('/items', { name: 'Example' });
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ name: 'Example' });
  });
});
