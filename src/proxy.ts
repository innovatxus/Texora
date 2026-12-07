import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_DENIED_PATH, decideAccess, signInPathFor } from "@/lib/auth/access";
import { requiredPermissionForPath } from "@/lib/auth/rbac";
import type { Session } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/session-cookie";
import { cookieOptions, expireCookie } from "@/lib/storage/cookies.server";
import { COOKIES } from "@/lib/storage/registry";
import { visitorIdChange } from "@/lib/storage/visitor-id";
import { isKnownPath } from "@/config/routes";
import {
  DEFAULT_LOCALE,
  isEnglishOnly,
  isLocale,
  LOCALE_HEADER,
  localeFromAcceptLanguage,
  localizePath,
  splitLocale,
  type Locale,
} from "@/i18n/config";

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

/** A page that always renders the branded 404 (it calls notFound()). */
const NOT_FOUND_PATH = "/page-not-found";

type LanguageRoute =
  | { type: "redirect"; response: NextResponse }
  | { type: "page"; locale: Locale; path: string; internal: boolean };

/**
 * Which language a request is in, from its URL: `/ar/…` is Arabic and the
 * bare URL English. A first visit to a bare URL follows the language the
 * visitor chose before (cookie) or their browser's language; `/en/…` is
 * always sent to the bare URL, and areas still English-only drop `/ar`.
 */
function languageRoute(request: NextRequest): LanguageRoute {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/api" || pathname.startsWith("/api/") || pathname.startsWith("/_")) {
    return { type: "page", locale: DEFAULT_LOCALE, path: pathname, internal: true };
  }
  const { locale, path, prefixed } = splitLocale(pathname);
  const to = (target: string, status: 307 | 308) => ({
    type: "redirect" as const,
    response: NextResponse.redirect(new URL(`${target}${search}`, request.url), status),
  });
  if (prefixed && locale === DEFAULT_LOCALE) return to(path, 308);
  if (prefixed && isEnglishOnly(path)) return to(path, 307);

  const reading = request.method === "GET" || request.method === "HEAD";
  if (!prefixed && reading && !isEnglishOnly(path)) {
    const chosen = request.cookies.get(COOKIES.language.name)?.value;
    const preferred = isLocale(chosen)
      ? chosen
      : localeFromAcceptLanguage(request.headers.get("accept-language"));
    if (preferred && preferred !== DEFAULT_LOCALE) return to(localizePath(path, preferred), 307);
  }
  return { type: "page", locale, path, internal: false };
}

/** The page's response in its language: the URL is served from `app/[lang]`. */
function serve(
  request: NextRequest,
  route: Extract<LanguageRoute, { type: "page" }>,
  path = route.path,
  status?: number,
): NextResponse {
  if (route.internal) return NextResponse.next();
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, route.locale);
  const target = new URL(
    `/${route.locale}${path === "/" ? "" : path}${request.nextUrl.search}`,
    request.url,
  );
  const response = NextResponse.rewrite(target, {
    request: { headers },
    ...(status ? { status } : {}),
  });
  // A first visit to an Arabic page remembers Arabic (a choice made with the
  // switcher is never overwritten).
  if (route.locale !== DEFAULT_LOCALE && !request.cookies.has(COOKIES.language.name)) {
    response.cookies.set(COOKIES.language.name, route.locale, cookieOptions("language"));
  }
  return response;
}

/**
 * Route access: the first of three enforcement points (proxy → Server Actions
 * → Firestore rules). This is an early, optimistic gate; every Server Action
 * and protected page re-checks authorisation itself.
 */
export async function proxy(request: NextRequest) {
  const route = languageRoute(request);
  if (route.type === "redirect") return withVisitorId(request, route.response);
  return withVisitorId(request, await routeAccess(request, route));
}

async function routeAccess(
  request: NextRequest,
  route: Extract<LanguageRoute, { type: "page" }>,
): Promise<NextResponse> {
  const { search } = request.nextUrl;
  const pathname = route.path;

  const permission = requiredPermissionForPath(pathname);
  if (!permission) {
    // Unknown top-level paths get a real 404 before any prerendered shell is sent.
    if (!route.internal && !isKnownPath(pathname)) {
      return serve(request, route, NOT_FOUND_PATH, 404);
    }
    return serve(request, route);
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
    const url = new URL(localizePath(signInPathFor(pathname), route.locale), request.url);
    url.searchParams.set("next", decision.next);
    const response = NextResponse.redirect(url);
    if (cookie && !session) expireCookie(response.cookies, "session");
    return response;
  }

  if (decision.type === "not_found") return serve(request, route, NOT_FOUND_PATH, 404);
  if (decision.type === "deny") return serve(request, route, ACCESS_DENIED_PATH, 403);
  return serve(request, route);
}

/** Which requests the proxy runs on. */
export const config = {
  // Everything except framework assets, media and files with an extension.
  matcher: ["/((?!_next/static|_next/image|media/|.*\\.[a-z0-9]+$).*)"],
};
