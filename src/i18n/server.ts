import { lang } from "next/root-params";
import { catalogueFor } from "./catalogue";
import { DEFAULT_LOCALE, isLocale, localizePath, type Locale } from "./config";
import { createTranslator, type Translator } from "./translate";

/**
 * The page's language, for Server Components and server utilities they call
 * (from the `[lang]` root segment, so pages stay prerendered). Server Actions
 * and route handlers use `@/i18n/request` instead.
 */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** The translator for this page's language. */
export async function getT(): Promise<Translator> {
  const locale = await getLocale();
  return createTranslator(locale, catalogueFor(locale));
}

/** A site path in this page's language: `/men` → `/ar/men` on Arabic pages. */
export async function localHref(path: string): Promise<string> {
  return localizePath(path, await getLocale());
}

/**
 * Canonical URL and hreflang links for a page: each language is its own
 * canonical page (`/men`, `/ar/men`), and English is the default.
 */
export async function languageAlternates(path: string) {
  const locale = await getLocale();
  return {
    canonical: localizePath(path, locale),
    languages: {
      "en-EG": localizePath(path, "en"),
      "ar-EG": localizePath(path, "ar"),
      "x-default": localizePath(path, "en"),
    },
  };
}
