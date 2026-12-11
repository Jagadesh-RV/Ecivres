export type PortalScope = "CUSTOMER" | "PROVIDER" | "ADMIN";

export interface StoredTokens {
  access_token: string;
  refresh_token?: string;
}

const PORTAL_STORAGE_KEYS: Record<PortalScope, string> = {
  CUSTOMER: "auth:customer",
  PROVIDER: "auth:provider",
  ADMIN: "auth:admin",
};

export function detectPortalScope(pathname?: string): PortalScope | null {
  const path =
    pathname ??
    (typeof window !== "undefined" ? window.location.pathname : "");

  if (path.startsWith("/provider") || path.startsWith("/login/provider")) {
    return "PROVIDER";
  }
  if (path.startsWith("/admin") || path.startsWith("/login/admin")) {
    return "ADMIN";
  }
  if (path.startsWith("/customer") || path.startsWith("/login/customer")) {
    return "CUSTOMER";
  }
  return null;
}

export function getStoredAuth(pathname?: string): StoredTokens | null {
  if (typeof window === "undefined") return null;

  const scope = detectPortalScope(pathname);
  const candidateKeys = scope
    ? [PORTAL_STORAGE_KEYS[scope], "auth"]
    : ["auth", PORTAL_STORAGE_KEYS.CUSTOMER, PORTAL_STORAGE_KEYS.PROVIDER, PORTAL_STORAGE_KEYS.ADMIN];

  for (const key of candidateKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.access_token) {
          return parsed;
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }
  return null;
}

export function setStoredAuth(
  tokens: StoredTokens,
  scope?: PortalScope | null,
): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(tokens);
  const resolvedScope = scope ?? detectPortalScope();

  if (resolvedScope) {
    localStorage.setItem(PORTAL_STORAGE_KEYS[resolvedScope], serialized);
  }
  // Keep global fallback updated for shared pages such as /profile-setup
  localStorage.setItem("auth", serialized);
}

export function clearStoredAuth(pathname?: string): void {
  if (typeof window === "undefined") return;
  const scope = detectPortalScope(pathname);
  if (scope) {
    localStorage.removeItem(PORTAL_STORAGE_KEYS[scope]);
  }
  localStorage.removeItem("auth");
}
