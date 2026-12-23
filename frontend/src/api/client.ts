import type { ApiFieldError } from '../types';
import { getStoredToken } from '../utils/storage';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  fieldErrors: ApiFieldError[];

  constructor(message: string, status: number, fieldErrors: ApiFieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
  skipUnauthorizedHandler?: boolean;
}

export function extractErrorMessage(
  data: unknown,
  fallback: string,
): { message: string; fieldErrors: ApiFieldError[] } {
  if (!data || typeof data !== 'object') {
    return { message: fallback, fieldErrors: [] };
  }
  const obj = data as { message?: unknown; errors?: unknown };
  const fieldErrors: ApiFieldError[] = [];

  if (Array.isArray(obj.errors)) {
    for (const item of obj.errors) {
      if (item && typeof item === 'object' && 'message' in item) {
        const err = item as { field?: unknown; message?: unknown };
        fieldErrors.push({
          field: typeof err.field === 'string' ? err.field : '',
          message: String(err.message),
        });
      }
    }
  }

  if (typeof obj.message === 'string' && obj.message.trim()) {
    return { message: obj.message, fieldErrors };
  }

  if (fieldErrors.length > 0) {
    return {
      message: fieldErrors.map((e) => e.message).join(' • '),
      fieldErrors,
    };
  }

  return { message: fallback, fieldErrors };
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, skipAuth = false, skipUnauthorizedHandler = false, headers, ...rest } = options;

  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(headers as Record<string, string>),
  };

  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please verify the backend API is running.',
      0,
    );
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    const text = await response.text();
    if (text) {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedHandler && unauthorizedHandler) {
      unauthorizedHandler();
    }

    const fallback =
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : response.status === 403
          ? 'You do not have permission to perform this action.'
          : response.status === 404
            ? 'The requested resource was not found.'
            : response.status >= 500
              ? 'An unexpected server error occurred. Please try again.'
              : `Request failed with status ${response.status}.`;

    const { message, fieldErrors } = extractErrorMessage(data, fallback);
    throw new ApiError(message, response.status, fieldErrors);
  }

  return data as T;
}
