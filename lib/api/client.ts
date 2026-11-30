import { API_BASE_URL } from "../config";
import { ApiError } from "./errors";
import { clearAccessToken, getAccessToken } from "./token";

export interface ClientOptions extends Omit<RequestInit, "body" | "headers"> {
  body?: unknown;
  headers?: Record<string, string>;
  /** Skip Authorization header (identify / login / set-password). */
  skipAuth?: boolean;
  /** Expect binary response (receipt download). */
  raw?: boolean;
}

type UnauthorizedHandler = () => void;

let onUnauthorized: UnauthorizedHandler | null = null;
/** Pirai api/error-handling: single 401 logout for parallel failures. */
let isHandling401 = false;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function unwrapData<T>(json: unknown): T {
  if (
    json &&
    typeof json === "object" &&
    "data" in json &&
    (json as { data: unknown }).data !== undefined
  ) {
    return (json as { data: T }).data;
  }
  return json as T;
}

export function unwrapList<T>(json: unknown): T[] {
  const data = unwrapData<unknown>(json);
  if (Array.isArray(data)) return data as T[];
  throw new ApiError(
    "INVALID_RESPONSE",
    "Expected a list response from the server",
    500,
    json
  );
}

function handleUnauthorized(skipAuth?: boolean) {
  clearAccessToken();
  if (skipAuth) return;
  if (isHandling401) return;
  isHandling401 = true;
  try {
    onUnauthorized?.();
  } finally {
    const reset = () => {
      isHandling401 = false;
    };
    if (typeof window !== "undefined") {
      window.setTimeout(reset, 1000);
    } else {
      isHandling401 = false;
    }
  }
}

export async function apiRequest<T>(
  path: string,
  options: ClientOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: options.raw ? "*/*" : "application/json",
    ...options.headers,
  };

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (!options.skipAuth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const { body, headers: _h, skipAuth, raw, ...rest } = options;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch (err) {
    throw ApiError.network(err);
  }

  if (res.status === 401) {
    handleUnauthorized(skipAuth);
    const text = await res.text();
    throw ApiError.fromResponse(401, text ? safeParse(text) : null);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  if (raw) {
    if (!res.ok) {
      const text = await res.text();
      throw ApiError.fromResponse(res.status, text ? safeParse(text) : null);
    }
    return res as unknown as T;
  }

  const text = await res.text();
  const json = text ? safeParse(text) : null;

  if (!res.ok) {
    throw ApiError.fromResponse(res.status, json);
  }

  return json as T;
}

export function expiresAtFromSeconds(expiresIn: number): string {
  return new Date(Date.now() + expiresIn * 1000).toISOString();
}
