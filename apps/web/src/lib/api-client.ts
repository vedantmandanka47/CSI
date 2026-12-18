export interface ApiErrorDetail {
  code: string;
  message: string;
  fields?: Record<string, string | string[]>;
}

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
}

export const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;
export const AUTH_SESSION_EXPIRED_EVENT = 'csi:auth-session-expired';

const AUTH_PUBLIC_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/auth/verify-email',
  '/api/auth/me',
]);

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)(?:__Host-)?csi_csrf=([^;]+)'));
  return match ? decodeURIComponent(match[2] ?? '') : null;
}

export async function ensureCsrfToken(): Promise<string | null> {
  let token = getCsrfTokenFromCookie();
  if (token) return token;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch('/api/auth/csrf', {
      method: 'GET',
      credentials: 'include',
      signal: controller.signal,
    });
    if (res.ok) {
      const data = await res.json();
      token = data.csrfToken ?? getCsrfTokenFromCookie();
    }
  } catch {
    // If CSRF handshake fails, fallback gracefully
  } finally {
    clearTimeout(timeoutId);
  }
  return token;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    if (timedOut) {
      throw new ApiError(408, 'REQUEST_TIMEOUT', 'Request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS, retries, ...fetchOptions } = options;
  const method = (fetchOptions.method || 'GET').toUpperCase();
  const headers = new Headers(fetchOptions.headers || {});

  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  // Mutating requests require CSRF token (ARCH-14, SEC-04)
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    if (!headers.has('X-CSRF-Token')) {
      const token = await ensureCsrfToken();
      if (token) {
        headers.set('X-CSRF-Token', token);
      }
    }
    if (fetchOptions.body && typeof fetchOptions.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = normalizedPath.startsWith('/api') ? normalizedPath : `/api${normalizedPath}`;
  const maxRetries = retries ?? (method === 'GET' || method === 'HEAD' ? 1 : 0);

  let response: Response | null = null;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      response = await fetchWithTimeout(
        url,
        {
          ...fetchOptions,
          method,
          headers,
          credentials: 'include',
        },
        timeoutMs,
      );

      // Retry idempotent requests once on transient gateway errors (502/503/504)
      if (
        attempt < maxRetries &&
        (response.status === 502 || response.status === 503 || response.status === 504)
      ) {
        continue;
      }
      break;
    } catch (err: unknown) {
      lastError = err;
      const isTimeout = err instanceof ApiError && err.status === 408;
      if (attempt < maxRetries && !isTimeout && !fetchOptions.signal?.aborted) {
        continue;
      }
      throw err;
    }
  }

  if (!response) {
    throw lastError ?? new ApiError(503, 'NETWORK_ERROR', 'Network request failed.');
  }

  if (
    response.status === 401 &&
    !AUTH_PUBLIC_PATHS.has(url) &&
    typeof window !== 'undefined'
  ) {
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
  }

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const errorData: ApiErrorDetail = data?.error || {
      code: `HTTP_${response.status}`,
      message: response.statusText || 'An error occurred during request',
    };

    // The API returns a string for a schema issue and an array for grouped errors.
    const fields = errorData.fields
      ? Object.fromEntries(
          Object.entries(errorData.fields).map(([name, messages]) => [
            name,
            typeof messages === 'string' ? [messages] : messages,
          ]),
        )
      : undefined;
    throw new ApiError(response.status, errorData.code, errorData.message, fields);
  }

  return data as T;
}

export const apiClient = {
  get: <T>(path: string, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(path: string, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
};
