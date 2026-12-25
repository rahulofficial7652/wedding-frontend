import { ApiError, type ErrorResponse } from "@/types/api.types";
import type { AuthUser } from "@/types/auth.types";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080"
).replace(/\/$/, "");

const TOKEN_STORAGE_KEY = "wedding_album_jwt_token";
const USER_STORAGE_KEY = "wedding_album_auth_user";

export const AUTH_UNAUTHORIZED_EVENT = "wedding-album:unauthorized";
export const AUTH_ACCOUNT_INACTIVE_EVENT = "wedding-album:account-inactive";
export const ACCOUNT_INACTIVE_MESSAGE =
  "Your account is pending admin activation or suspended. Contact support.";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "email" in parsed &&
      "name" in parsed &&
      "role" in parsed
    ) {
      const record = parsed as Record<string, unknown>;
      if (
        typeof record.email === "string" &&
        typeof record.name === "string" &&
        typeof record.role === "string"
      ) {
        return {
          email: record.email,
          name: record.name,
          role: record.role,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: AuthUser): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  responseType?: "json" | "text";
  signal?: AbortSignal;
}

function parseErrorResponse(
  value: unknown,
  fallbackStatus: number,
  requestIdHeader: string | null
): ErrorResponse | null {
  if (typeof value !== "object" || value === null) return null;
  const obj = value as Record<string, unknown>;
  if (typeof obj.errorCode !== "string" || typeof obj.message !== "string") {
    return null;
  }
  return {
    status: typeof obj.status === "number" ? obj.status : fallbackStatus,
    errorCode: obj.errorCode,
    message: obj.message,
    timestamp:
      typeof obj.timestamp === "string" ? obj.timestamp : new Date().toISOString(),
    requestId:
      typeof obj.requestId === "string" || obj.requestId === null
        ? obj.requestId
        : requestIdHeader,
  };
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    query,
    headers = {},
    skipAuth = false,
    responseType = "json",
    signal,
  } = options;

  const requestHeaders = new Headers(headers);
  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: skipAuth ? "omit" : "include",
      cache: "no-store",
      signal,
    });
  } catch {
    throw new ApiError({
      status: 0,
      errorCode: "NETWORK_ERROR",
      message: "Unable to connect to the server. Please check your network connection.",
      timestamp: new Date().toISOString(),
      requestId: null,
    });
  }

  if (!response.ok) {
    const requestIdHeader = response.headers.get("X-Request-Id");
    let parsedError: ErrorResponse | null = null;

    try {
      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        const json: unknown = await response.json();
        parsedError = parseErrorResponse(
          json,
          response.status,
          requestIdHeader
        );
      } else {
        const text = await response.text();
        if (text.trim().length > 0) {
          parsedError = {
            status: response.status,
            errorCode: `HTTP_${response.status}`,
            message: text.trim(),
            timestamp: new Date().toISOString(),
            requestId: requestIdHeader,
          };
        }
      }
    } catch {
      // Fallback to default status error below
    }

    const rawPayload: ErrorResponse = parsedError ?? {
      status: response.status,
      errorCode: `HTTP_${response.status}`,
      message:
        response.status === 401
          ? "Your session has expired. Please sign in again."
          : response.status === 403
            ? "You don't have permission to access this resource."
            : response.statusText || "An unexpected error occurred.",
      timestamp: new Date().toISOString(),
      requestId: requestIdHeader,
    };

    const errorPayload: ErrorResponse =
      rawPayload.errorCode === "ACCOUNT_INACTIVE"
        ? { ...rawPayload, message: ACCOUNT_INACTIVE_MESSAGE }
        : rawPayload;

    if (!skipAuth && typeof window !== "undefined") {
      if (errorPayload.errorCode === "ACCOUNT_INACTIVE") {
        clearAuthSession();
        window.dispatchEvent(new CustomEvent(AUTH_ACCOUNT_INACTIVE_EVENT));
      } else if (response.status === 401) {
        clearAuthSession();
        window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
      }
    }

    throw new ApiError(errorPayload);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (responseType === "text") {
    const text = await response.text();
    return text as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  const fallbackText = await response.text();
  return fallbackText as T;
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof ApiError) {
    if (error.errorCode === "ACCOUNT_INACTIVE") {
      return ACCOUNT_INACTIVE_MESSAGE;
    }
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
