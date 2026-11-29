import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_DENIED_PATH, decideAccess, signInPathFor } from "@/lib/auth/access";
import { requiredPermissionForPath } from "@/lib/auth/rbac";
import type { Session } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/session-cookie";
import { cookieOptions, expireCookie } from "@/lib/storage/cookies.server";
import { COOKIES } from "@/lib/storage/registry";
import { visitorIdChange } from "@/lib/storage/visitor-id";
import { isKnownPath } from "@/config/routes";

/**
 * Adds or removes the anonymous visitor id to match personalisation consent.
 * Cookies only: no database call, so every request stays fast.
 */
function withVisitorId(request: NextRequest, response: NextResponse): NextResponse {
  const change = visitorIdChange(request.cookies);
  if (change?.type === "set") {
    response.cookies.set(COOKIES.visitorId.name, change.value, cookieOptions("visitorId"));
  } else if (change?.type === "clear") {
    expireCookie(response.cookies, "visitorId");
  }
  return response;
}

/**
 * Route access: the first of three enforcement points (proxy → Server Actions
 * → Firestore rules). This is an early, optimistic gate; every Server Action
 * and protected page re-checks authorisation itself.
 */
export async function proxy(request: NextRequest) {
  return withVisitorId(request, await routeAccess(request));
}

async function routeAccess(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  const permission = requiredPermissionForPath(pathname);
  if (!permission) {
    // Unknown top-level paths get a real 404 before any prerendered shell is sent.
    if (!isKnownPath(pathname)) {
      return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
    }
    return NextResponse.next();
  }

  const cookie = request.cookies.get(SESSION_COOKIE)?.value;
  // Revocation is checked on every mutation; skipping it here keeps navigation fast.
  // The Firebase Admin SDK is loaded only here, for protected paths, so public pages
  // never depend on it. If it can't load or verify, treat the visitor as signed out:
  // the page and its Server Actions check access again themselves.
  let session: Session | null = null;
  if (cookie) {
    try {
      const { verifySessionCookie } = await import("@/lib/auth/session");
      session = await verifySessionCookie(cookie, { checkRevoked: false });
    } catch (error) {
      console.error("proxy.session_check_failed", error);
    }
  }

  const decision = decideAccess(pathname, search, session?.role ?? null);

  if (decision.type === "sign_in") {
    const url = new URL(signInPathFor(pathname), request.url);
    url.searchParams.set("next", decision.next);
    const response = NextResponse.redirect(url);
    if (cookie && !session) expireCookie(response.cookies, "session");
    return response;
  }

  if (decision.type === "not_found") {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }

  if (decision.type === "deny") {
    return NextResponse.rewrite(new URL(ACCESS_DENIED_PATH, request.url), { status: 403 });
  }

  return NextResponse.next();
}

/** Which requests the proxy runs on. */
export const config = {
  // Everything except framework assets, media and files with an extension.
  matcher: ["/((?!_next/static|_next/image|media/|.*\\.[a-z0-9]+$).*)"],
};
