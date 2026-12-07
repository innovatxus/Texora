import { ar } from "./ar";
import type { Locale } from "./config";
import type { Catalogue } from "./translate";

const EMPTY: Catalogue = {};

/** The translations for a language (English is the source text, so it has none). */
export function catalogueFor(locale: Locale): Catalogue {
  return locale === "ar" ? ar : EMPTY;
}
