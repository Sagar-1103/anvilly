import { secureStore } from './secure-store';

const webUrl = process.env.EXPO_PUBLIC_WEB_URL?.trim();
const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL?.trim();

if (!webUrl || !backendUrl) {
  throw new Error('Missing EXPO_PUBLIC_WEB_URL or EXPO_PUBLIC_BACKEND_URL');
}

export const config = {
  webUrl,
  backendUrl,
};

interface RequestOptions extends RequestInit {
  endpoint: string;
  baseUrl?: string;
  timeoutMs?: number;
}

export async function request<T = any>({
  endpoint,
  baseUrl = config.webUrl,
  timeoutMs,
  ...options
}: RequestOptions): Promise<{ data: T; status: number }> {
  const token = await secureStore.getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;
  const isGet = !options.method || options.method.toUpperCase() === 'GET';
  const effectiveTimeout = timeoutMs ?? (isGet ? 15_000 : 90_000);
  const controller = !options.signal ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), effectiveTimeout)
    : null;

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      signal: options.signal ?? controller?.signal,
    });

    const isJson = res.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await res.json() : await res.text();

    if (!res.ok) {
      const message =
        typeof data === 'object' && data?.message
          ? data.message
          : `Request failed with status ${res.status}`;
      throw new ApiError(message, res.status, data);
    }

    return { data, status: res.status };
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    const message =
      err?.name === 'AbortError'
        ? 'Request timed out'
        : err?.message || 'Network request failed';
    throw new ApiError(message, 0, null);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function isNetworkError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 0;
}

export function isNotFoundError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404;
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}
