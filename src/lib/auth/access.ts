import { hasPermission, requiredPermissionForPath, type Role } from "./rbac";

/** Where signed-out visitors are sent when a page needs an account. */
export const SIGN_IN_PATH = "/auth/signin";
/** Where signed-out visitors to the merchant portal are sent. */
export const MERCHANT_SIGN_IN_PATH = "/merchant/sign-in";
/** Where signed-out visitors to the back office are sent: the team's own sign-in. */
export const STAFF_SIGN_IN_PATH = "/admin/sign-in";
/** Where signed-in users without permission are sent. */
export const ACCESS_DENIED_PATH = "/access-denied";

export type AccessDecision =
  { type: "allow" } | { type: "sign_in"; next: string } | { type: "deny" } | { type: "not_found" };

/**
 * Private pages that answer "not found" to anyone without access (instead of
 * asking them to sign in), so shoppers can't tell they exist: shop pages.
 */
const HIDDEN_PREFIXES = ["/shops"] as const;

/**
 * Route-level decision used by the proxy. Pure, so it is unit tested.
 * `role` is null when there is no valid session.
 */
export function decideAccess(pathname: string, search: string, role: Role | null): AccessDecision {
  const permission = requiredPermissionForPath(pathname);
  if (!permission) return { type: "allow" };
  const allowed = role !== null && role !== "guest" && hasPermission(role, permission);
  if (allowed) return { type: "allow" };
  if (HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)))
    return { type: "not_found" };
  if (role === null || role === "guest") return { type: "sign_in", next: `${pathname}${search}` };
  return { type: "deny" };
}

/** The sign-in page for a protected path: merchants have their own. */
export function signInPathFor(pathname: string): string {
  if (pathname === "/merchant" || pathname.startsWith("/merchant/")) return MERCHANT_SIGN_IN_PATH;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return STAFF_SIGN_IN_PATH;
  return SIGN_IN_PATH;
}

/**
 * Only same-site relative paths may be used as a post-sign-in redirect.
 * Browsers drop tabs and newlines from URLs and read a backslash as "/", so
 * "/<tab>/evil.com" would become "//evil.com": anything with control
 * characters or backslashes is refused, and what's left must resolve to
 * this site's own origin (OWASP unvalidated-redirects guidance).
 */
export function safeNextPath(value: string | null | undefined, fallback = "/account"): string {
  if (!value || value.length > 2048 || !value.startsWith("/")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  const base = "https://same-origin.invalid";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return fallback;
  }
  if (url.origin !== base) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}
