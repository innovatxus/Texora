import "server-only";
import { cookies, headers } from "next/headers";
import { isGranted, parseConsent, withPrivacySignal, type ConsentRecord } from "./consent-record";
import { COOKIES, type CookieId } from "./registry";

/**
 * Typed cookie access for Server Components, Server Functions, Route
 * Handlers and the proxy. Every cookie gets the registry's flags: Secure in
 * production, SameSite=Lax, an explicit lifetime and path, httpOnly unless
 * page scripts must read it.
 */

export interface CookieOptions {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge?: number;
}

/** The options a registered cookie is always set with. */
export function cookieOptions(id: CookieId, maxAge?: number): CookieOptions {
  const entry = COOKIES[id];
  const lifetime = maxAge ?? entry.maxAgeSeconds;
  return {
    httpOnly: entry.httpOnly,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: entry.path,
    ...(lifetime === null ? {} : { maxAge: lifetime }),
  };
}

/** A registered cookie's value, or null. */
export async function readServerCookie(id: CookieId): Promise<string | null> {
  return (await cookies()).get(COOKIES[id].name)?.value ?? null;
}

/** Whether the request carries a Global Privacy Control signal (`Sec-GPC: 1`). */
export async function readServerPrivacySignal(): Promise<boolean> {
  return (await headers()).get("sec-gpc") === "1";
}

/**
 * The visitor's consent in effect, read on the server (null until they
 * choose), so Server Components can personalise without a flash. A GPC
 * signal turns marketing off.
 */
export async function readServerConsent(): Promise<ConsentRecord | null> {
  const record = parseConsent(await readServerCookie("consent"));
  return record && withPrivacySignal(record, await readServerPrivacySignal());
}

/**
 * Sets a registered cookie (Server Functions and Route Handlers only). A
 * no-op, returning false, without consent for its category.
 */
export async function writeServerCookie(
  id: CookieId,
  value: string,
  { maxAge }: { maxAge?: number } = {},
): Promise<boolean> {
  const entry = COOKIES[id];
  if (entry.category !== "necessary" && !isGranted(await readServerConsent(), entry.category)) {
    return false;
  }
  (await cookies()).set(entry.name, value, cookieOptions(id, maxAge));
  return true;
}

/** Removes a registered cookie (on its own path). */
export async function deleteServerCookie(id: CookieId): Promise<void> {
  const entry = COOKIES[id];
  (await cookies()).delete({ name: entry.name, path: entry.path });
}

/** Removes a registered cookie on a proxy or route response. */
export function expireCookie(
  target: { delete: (options: { name: string; path: string }) => unknown },
  id: CookieId,
): void {
  const entry = COOKIES[id];
  target.delete({ name: entry.name, path: entry.path });
}
