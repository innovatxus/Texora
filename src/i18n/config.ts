/**
 * The site's languages. English is the default and lives at the bare URL
 * (`/men`); Egyptian Arabic lives under `/ar` (`/ar/men`), right to left.
 * Pure, so the proxy, server and client all share it.
 */

export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Text direction, set on <html> by the server so nothing flips after load. */
export function dirFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/**
 * The Intl locale for numbers, prices and dates. Arabic keeps Western digits
 * (123), as Egyptian shops and phone numbers do; month names are Arabic.
 */
export function intlLocale(locale: Locale): string {
  return locale === "ar" ? "ar-EG-u-nu-latn" : "en-EG";
}

/** The language's own name, for the switcher. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ar: "العربية" };

/** `<html lang>` values: Egyptian Arabic and English as used in Egypt. */
export const HTML_LANG: Record<Locale, string> = { en: "en-EG", ar: "ar-EG" };

/**
 * Areas still English-only: the back office (`/ar/admin…` opens the English
 * pages) and developer pages. The shop and the merchant portal are bilingual.
 */
const ENGLISH_ONLY_PREFIXES = ["/admin", "/styleguide", "/api"] as const;

export function isEnglishOnly(path: string): boolean {
  return ENGLISH_ONLY_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

/** Splits `/ar/men?x` into its language and the path without it. */
export function splitLocale(pathname: string): { locale: Locale; path: string; prefixed: boolean } {
  for (const locale of LOCALES) {
    if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) {
      return { locale, path: pathname.slice(locale.length + 1) || "/", prefixed: true };
    }
  }
  return { locale: DEFAULT_LOCALE, path: pathname, prefixed: false };
}

/**
 * The URL of a site path in a language: `/men` → `/ar/men`. Leaves external
 * links, anchors, already-prefixed and English-only paths alone, so it is
 * safe to call on any href.
 */
export function localizePath(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const [pathAndQuery = "", hash = ""] = href.split(/(?=#)/);
  const [pathname = "/", query = ""] = pathAndQuery.split(/(?=\?)/);
  const { path } = splitLocale(pathname);
  if (locale === DEFAULT_LOCALE || isEnglishOnly(path)) return `${path}${query}${hash}`;
  return `/${locale}${path === "/" ? "" : path}${query}${hash}`;
}

/** Picks the best supported language from an Accept-Language header. */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag: tag.trim().toLowerCase(), q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter((x) => x.tag && x.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return null;
}

/** Header the proxy sets on every page request, for Server Actions and route handlers. */
export const LOCALE_HEADER = "x-texora-locale";
