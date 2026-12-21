import { API_BASE_URL, setAuthSession } from "@/lib/api-client";
import type { AuthUser } from "@/types/auth.types";

const DEFAULT_GOOGLE_OAUTH_PATH = "/oauth2/authorization/google";

function decodeBase64Url(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + "=".repeat(padLength);
    const binary = window.atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function formatNameFromEmail(email: string): string {
  const local = email.split("@")[0]?.trim();
  if (!local) return "Studio User";
  return local
    .replace(/[._+-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getGoogleLoginUrl(): string {
  const explicitUrl = process.env.NEXT_PUBLIC_GOOGLE_OAUTH_URL?.trim();
  if (explicitUrl) {
    return explicitUrl;
  }

  const configuredPath =
    process.env.NEXT_PUBLIC_GOOGLE_OAUTH_PATH?.trim() ||
    DEFAULT_GOOGLE_OAUTH_PATH;
  const normalizedPath = configuredPath.startsWith("/")
    ? configuredPath
    : `/${configuredPath}`;

  return `${API_BASE_URL}${normalizedPath}`;
}

export function startGoogleLogin(): void {
  if (typeof window === "undefined") return;
  window.location.assign(getGoogleLoginUrl());
}

export function decodeJwtUser(token: string): AuthUser | null {
  if (typeof window === "undefined") return null;

  const parts = token.split(".");
  const payloadSegment = parts[1];
  if (parts.length !== 3 || !payloadSegment) return null;

  const json = decodeBase64Url(payloadSegment);
  if (!json) return null;

  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null) return null;
    const claims = parsed as Record<string, unknown>;

    if (
      typeof claims.exp === "number" &&
      claims.exp * 1000 <= Date.now()
    ) {
      return null;
    }

    const email =
      typeof claims.email === "string" && claims.email.trim().length > 0
        ? claims.email.trim()
        : typeof claims.sub === "string" && claims.sub.trim().length > 0
          ? claims.sub.trim()
          : "";

    if (!email) return null;

    const name =
      typeof claims.name === "string" && claims.name.trim().length > 0
        ? claims.name.trim()
        : formatNameFromEmail(email);

    const role =
      typeof claims.role === "string" && claims.role.trim().length > 0
        ? claims.role.trim().replace(/^ROLE_/, "").toUpperCase()
        : "PHOTOGRAPHER";

    return { email, name, role };
  } catch {
    return null;
  }
}

export type GoogleLoginResult =
  | { ok: true; user: AuthUser; redirectTo: string }
  | { ok: false; error: string };

export function completeGoogleLoginFromToken(token: string): GoogleLoginResult {
  const trimmed = token.trim();
  if (!trimmed) {
    return { ok: false, error: "Missing authentication token from Google sign-in." };
  }

  const user = decodeJwtUser(trimmed);
  if (!user) {
    return { ok: false, error: "Invalid or expired Google sign-in token. Please try again." };
  }

  setAuthSession(trimmed, user);
  const redirectTo = user.role === "SUPERADMIN" ? "/admin" : "/albums";
  return { ok: true, user, redirectTo };
}

export function consumeGoogleOAuthTokenFromLocation(): GoogleLoginResult | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");
  if (!token) return null;

  const result = completeGoogleLoginFromToken(token);
  params.delete("token");
  const nextQuery = params.toString();
  const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}${window.location.hash}`;
  window.history.replaceState({}, "", cleanUrl);
  return result;
}
