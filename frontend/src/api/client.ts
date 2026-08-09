import { API_BASE_URL } from '../config';

type QueryValue = string | number | boolean | null | undefined;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function buildQuery(params: object = {}): string {
  const query = new URLSearchParams();
  Object.entries(params as Record<string, QueryValue>).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const serialized = query.toString();
  return serialized ? `?${serialized}` : '';
}

async function parseError(response: Response): Promise<ApiError> {
  let details: unknown;
  let message = `Request failed (${response.status})`;
  try {
    details = await response.json();
    if (typeof details === 'object' && details !== null && 'detail' in details) {
      const detail = (details as { detail: unknown }).detail;
      message = typeof detail === 'string' ? detail : message;
    }
  } catch {
    const text = await response.text().catch(() => '');
    if (text) message = text;
  }
  return new ApiError(message, response.status, details);
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (!response.ok) throw await parseError(response);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function apiDownload(path: string, signal?: AbortSignal): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}${path}`, { signal });
  if (!response.ok) throw await parseError(response);
  return response.blob();
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.name !== 'AbortError') return error.message;
  return 'Something went wrong. Please try again.';
}
