import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient, ApiError, AUTH_SESSION_EXPIRED_EVENT } from '@/lib/api-client.js';

describe('Web apiClient (ARCH-14, ARCH-15)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes GET path and sets Accept application/json header', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ status: 'ok' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const res = await apiClient.get('/health');

    expect(res).toEqual({ status: 'ok' });
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/health',
      expect.objectContaining({
        method: 'GET',
        headers: expect.any(Headers),
      }),
    );
  });

  it('throws ApiError with standard error code and message on 400 validation error', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid payload submitted',
          fields: { email: ['Invalid email address'] },
        },
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await expect(apiClient.post('/auth/signup', { email: 'bad' })).rejects.toThrow(ApiError);

    try {
      await apiClient.post('/auth/signup', { email: 'bad' });
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(400);
      expect(apiErr.code).toBe('VALIDATION_ERROR');
      expect(apiErr.message).toBe('Invalid payload submitted');
      expect(apiErr.fields?.['email']).toContain('Invalid email address');
    }
  });

  it('preserves complete validation messages for both API field formats', async () => {
    const fields = { email: 'Invalid email address', name: ['Required', 'Too short'] };
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json(
            { error: { code: 'VALIDATION_ERROR', message: 'Invalid', fields } },
            { status: 400 },
          ),
        ),
    );
    await expect(apiClient.get('/example')).rejects.toMatchObject({
      fields: { email: ['Invalid email address'], name: fields.name },
    });
  });

  it('attaches CSRF token on mutating POST requests when cookie exists', async () => {
    // Mock document.cookie
    Object.defineProperty(globalThis, 'document', {
      value: { cookie: 'csi_csrf=mock-csrf-token-123' },
      writable: true,
      configurable: true,
    });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ message: 'success' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await apiClient.post('/auth/login', { email: 'u@gcet.ac.in', password: 'p' });

    expect(mockFetch).toHaveBeenCalled();
    const calls = mockFetch.mock.calls;
    const requestOptions = calls[0]?.[1] as RequestInit;
    const headers = requestOptions.headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('mock-csrf-token-123');
  });

  it('attaches CSRF token from __Host-csi_csrf cookie in production (TASK-047)', async () => {
    Object.defineProperty(globalThis, 'document', {
      value: { cookie: '__Host-csi_csrf=prod-csrf-token-456' },
      writable: true,
      configurable: true,
    });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ message: 'success' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await apiClient.post('/auth/logout', {});

    const requestOptions = mockFetch.mock.calls[0]?.[1] as RequestInit;
    const headers = requestOptions.headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('prod-csrf-token-456');
  });

  it('aborts hung requests after timeoutMs and throws 408 REQUEST_TIMEOUT (TASK-060)', async () => {
    const mockFetch = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted', 'AbortError'));
        });
      });
    });
    vi.stubGlobal('fetch', mockFetch);

    await expect(
      apiClient.get('/me/dashboard', { timeoutMs: 25, retries: 0 }),
    ).rejects.toMatchObject({
      status: 408,
      code: 'REQUEST_TIMEOUT',
    });
  });

  it('retries idempotent GET once on 503 transient failure (TASK-060)', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ error: { code: 'HTTP_503', message: 'Unavailable' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ recovered: true }),
      });
    vi.stubGlobal('fetch', mockFetch);

    const res = await apiClient.get<{ recovered: boolean }>('/health');
    expect(res).toEqual({ recovered: true });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('dispatches AUTH_SESSION_EXPIRED_EVENT on 401 from protected endpoints (TASK-060)', async () => {
    const dispatchedEvents: string[] = [];
    vi.stubGlobal('window', {
      dispatchEvent: (evt: Event) => {
        dispatchedEvents.push(evt.type);
        return true;
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ error: { code: 'UNAUTHENTICATED', message: 'Expired' } }),
      }),
    );

    await expect(apiClient.get('/me/dashboard', { retries: 0 })).rejects.toThrow(ApiError);
    expect(dispatchedEvents).toContain(AUTH_SESSION_EXPIRED_EVENT);
  });
});
