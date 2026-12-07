import { headers } from "next/headers";
import { catalogueFor } from "./catalogue";
import { DEFAULT_LOCALE, isLocale, LOCALE_HEADER, type Locale } from "./config";
import { createTranslator, type Translator } from "./translate";

/**
 * The request's language in Server Actions and route handlers: the proxy
 * sets it from the page's URL (`/ar/…` is Arabic).
 */
export async function getRequestLocale(): Promise<Locale> {
  try {
    const value = (await headers()).get(LOCALE_HEADER);
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    // Outside a request (scripts, tests): English.
    return DEFAULT_LOCALE;
  }
}

export async function getRequestT(): Promise<Translator> {
  const locale = await getRequestLocale();
  return createTranslator(locale, catalogueFor(locale));
}
