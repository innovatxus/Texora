import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { catalogueFor } from "@/i18n/catalogue";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { createTranslator, type Catalogue, type Translator } from "@/i18n/translate";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

/** Where the AI's translations of the team's content live: one document per language. */
export const siteTranslationsRef = (locale: Locale) =>
  getFirebaseAdmin().db.collection("siteTranslations").doc(locale);

/**
 * Translations of the content the team writes in the back office (home page,
 * category and collection names…), made by the AI when it's saved. Cached and
 * refreshed when new translations are stored ("translations" tag).
 */
export async function getContentCatalogue(locale: Locale): Promise<Catalogue> {
  "use cache";
  cacheTag("translations");
  cacheLife("hours");
  if (locale === DEFAULT_LOCALE) return {};
  const snap = await siteTranslationsRef(locale).get();
  return (snap.get("entries") as Catalogue | undefined) ?? {};
}

/** The site's own text plus the team's content, for translating loaded content. */
export async function contentTranslator(locale: Locale): Promise<Translator> {
  if (locale === DEFAULT_LOCALE) return createTranslator(locale, {});
  return createTranslator(locale, {
    ...(await getContentCatalogue(locale)),
    ...catalogueFor(locale),
  });
}
