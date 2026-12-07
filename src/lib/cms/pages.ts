import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { parseSnapshot } from "@/lib/data/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { cmsPageSchema, isModuleLive, type CmsPage } from "./modules";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { contentTranslator } from "@/lib/site-translations/catalogue";
import { translateFields } from "@/lib/site-translations/fields";

/**
 * A live CMS page with its currently scheduled modules. Cached for minutes so
 * schedule windows open and close on time without a deploy.
 */
export async function getLivePage(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): Promise<CmsPage | null> {
  "use cache";
  cacheTag("pages", `page:${slug}`, "translations");
  cacheLife("minutes");

  const page = parseSnapshot(
    cmsPageSchema,
    await getFirebaseAdmin().db.collection("pages").doc(slug).get(),
  );
  if (!page || page.status !== "live") return null;
  const now = Date.now();
  const modules = page.modules.filter((m) => isModuleLive(m, now));
  // Arabic pages show the AI's translation of the team's copy (English until it exists).
  if (locale === DEFAULT_LOCALE) return { ...page, modules };
  return { ...page, modules: translateFields(modules, await contentTranslator(locale)) };
}
