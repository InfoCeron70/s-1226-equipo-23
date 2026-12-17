export const AUTH_TOKEN_STORAGE_KEY = 'cv_auth_token';

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    return token && token.trim().length > 0 ? token.trim() : null;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignorar si el almacenamiento local está restringido
  }
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignorar si el almacenamiento local está restringido
  }
}

function buildUrl(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }

  const baseUrl = import.meta.env.VITE_API_URL?.trim() ?? '';
  if (!baseUrl) {
    throw new ApiError(
      0,
      'VITE_API_URL no está configurada en las variables de entorno.',
    );
  }

  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = endpoint.replace(/^\/+/, '');
  return normalizedPath
    ? `${normalizedBase}/${normalizedPath}`
    : normalizedBase;
}

function isRawBody(body: unknown): body is BodyInit {
  return (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body)
  );
}

async function parseErrorResponse(
  response: Response,
): Promise<{ message: string; details?: unknown }> {
  const fallbackMessage = `Error HTTP ${response.status}: ${response.statusText || 'Solicitud fallida'}`;
  const contentType = response.headers.get('content-type') ?? '';

  try {
    if (contentType.includes('application/json')) {
      const payload = (await response.json()) as Record<string, unknown>;
      const serverMessage =
        typeof payload.message === 'string'
          ? payload.message
          : typeof payload.error === 'string'
            ? payload.error
            : fallbackMessage;
      return { message: serverMessage, details: payload };
    }

    const text = (await response.text()).trim();
    return { message: text || fallbackMessage, details: text || undefined };
  } catch {
    return { message: fallbackMessage };
  }
}

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  endpoint: string,
  body?: unknown,
  options: RequestInit = {},
): Promise<T> {
  const url = buildUrl(endpoint);
  const headers = new Headers(options.headers);

  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  const token = getAuthToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let preparedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (isRawBody(body)) {
      preparedBody = body;
    } else {
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      preparedBody = JSON.stringify(body);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      method,
      headers,
      body: preparedBody,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Error de red al conectar con el servidor.';
    throw new ApiError(0, message);
  }

  if (!response.ok) {
    const { message, details } = await parseErrorResponse(response);
    throw new ApiError(response.status, message, details);
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const rawText = await response.text();
    return (rawText ? JSON.parse(rawText) : undefined) as T;
  }

  return (await response.text()) as unknown as T;
}

export const apiClient = {
  get<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return request<T>('GET', endpoint, undefined, options);
  },

  post<T>(
    endpoint: string,
    body?: unknown,
    options?: RequestInit,
  ): Promise<T> {
    return request<T>('POST', endpoint, body, options);
  },

  put<T>(
    endpoint: string,
    body?: unknown,
    options?: RequestInit,
  ): Promise<T> {
    return request<T>('PUT', endpoint, body, options);
  },

  delete<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return request<T>('DELETE', endpoint, undefined, options);
  },
};
