const DEFAULT_GOOGLE_OAUTH_PATH = "/oauth2/authorization/google";

export function getGoogleLoginUrl(): string {
  const explicitUrl = process.env.NEXT_PUBLIC_GOOGLE_OAUTH_URL?.trim();
  if (explicitUrl) {
    return explicitUrl;
  }

  const configuredPath =
    process.env.NEXT_PUBLIC_GOOGLE_OAUTH_PATH?.trim() ||
    DEFAULT_GOOGLE_OAUTH_PATH;
  return configuredPath.startsWith("/")
    ? configuredPath
    : `/${configuredPath}`;
}

export function startGoogleLogin(): void {
  if (typeof window === "undefined") return;
  window.location.assign(getGoogleLoginUrl());
}
