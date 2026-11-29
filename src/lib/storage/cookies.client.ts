import { notifyBrowserStateChanged } from "@/lib/browser/storage";
import { isGranted, parseConsent, withPrivacySignal, type ConsentRecord } from "./consent-record";
import {
  COOKIES,
  THIRD_PARTY_COOKIES,
  type ClientCookieId,
  type OptionalCategory,
} from "./registry";

/**
 * Browser helpers for the cookies page scripts may use (not httpOnly). Values
 * are URI-encoded on write and decoded on read.
 */

function rawCookie(name: string): string | null {
  try {
    const match = document.cookie.split(/;\s*/).find((part) => part.startsWith(`${name}=`));
    return match ? match.slice(name.length + 1) : null;
  } catch {
    return null;
  }
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** A readable cookie's value, or null (also when cookies are blocked). */
export function readClientCookie(id: ClientCookieId): string | null {
  const raw = rawCookie(COOKIES[id].name);
  return raw === null ? null : decode(raw);
}

/** Whether the browser sends a Global Privacy Control signal. */
export function privacySignal(): boolean {
  try {
    return (
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
    );
  } catch {
    return false;
  }
}

/** The visitor's consent in effect, read from the browser (GPC turns marketing off). */
export function currentConsent(): ConsentRecord | null {
  const record = parseConsent(readClientCookie("consent"));
  return record && withPrivacySignal(record, privacySignal());
}

/** Sets a readable cookie with the registry's lifetime. A no-op without consent for its category. */
export function writeClientCookie(id: ClientCookieId, value: string): boolean {
  const entry = COOKIES[id];
  if (!isGranted(currentConsent(), entry.category)) return false;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const maxAge = entry.maxAgeSeconds === null ? "" : `; Max-Age=${entry.maxAgeSeconds}`;
  try {
    document.cookie = `${entry.name}=${encodeURIComponent(value)}${maxAge}; Path=${entry.path}; SameSite=Lax${secure}`;
  } catch {
    return false;
  }
  notifyBrowserStateChanged();
  return true;
}

/** Removes a readable cookie. */
export function deleteClientCookie(id: ClientCookieId): void {
  const entry = COOKIES[id];
  try {
    document.cookie = `${entry.name}=; Max-Age=0; Path=${entry.path}; SameSite=Lax`;
  } catch {
    return;
  }
  notifyBrowserStateChanged();
}

/** This host and each parent domain a script may have set a cookie on (example.com, .example.com). */
export function cookieDomains(hostname: string): string[] {
  const labels = hostname.split(".");
  // An IP address or a single-label host (localhost) only has host-only cookies.
  if (labels.length < 2 || /^[\d.]+$/.test(hostname)) return [""];
  const parents = labels.slice(0, -1).map((_, i) => `; Domain=.${labels.slice(i).join(".")}`);
  return ["", ...parents];
}

/**
 * Deletes the cookies third-party tags set for a category (Google Analytics'
 * `_ga`, `_ga_*` and so on), on every domain they may have been set for.
 */
export function deleteThirdPartyCookies(category: OptionalCategory): void {
  const entries = THIRD_PARTY_COOKIES.filter((entry) => entry.category === category);
  if (entries.length === 0) return;
  try {
    const present = document.cookie
      .split(/;\s*/)
      .map((part) => part.slice(0, part.indexOf("=")))
      .filter(Boolean);
    const doomed = present.filter((name) =>
      entries.some((entry) => (entry.family ? name.startsWith(entry.name) : name === entry.name)),
    );
    for (const name of doomed) {
      for (const domain of cookieDomains(window.location.hostname)) {
        document.cookie = `${name}=; Max-Age=0; Path=/${domain}`;
      }
    }
    if (doomed.length > 0) notifyBrowserStateChanged();
  } catch {
    // Blocked cookies hold nothing to delete.
  }
}
