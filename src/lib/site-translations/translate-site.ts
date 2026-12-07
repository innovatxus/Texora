import "server-only";
import { after } from "next/server";
import { translateProductToArabic, translateTextsToArabic } from "@/lib/ai/suggest";
import { invalidate } from "@/lib/admin/revalidate";
import { catalogueFor } from "@/i18n/catalogue";
import { parseSnapshot } from "@/lib/data/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { refreshDraftTranslation } from "@/lib/merchant/product-translation";
import { storefrontTranslation } from "@/lib/merchant/translation-source";
import { logger } from "@/lib/observability/logger";
import { productSchema, type Product, type ProductTranslation } from "@/lib/validation/catalog";
import { productDraftDataSchema } from "@/lib/validation/merchant";
import { siteTranslationsRef } from "./catalogue";
import { contentTexts } from "./fields";

/** Texts per AI request: small enough to answer quickly and in full. */
const BATCH = 40;

/** Every text the team wrote in CMS pages, categories and collections. */
export async function collectSiteTexts(): Promise<string[]> {
  const { db } = getFirebaseAdmin();
  const [pages, categories, collections] = await Promise.all([
    db.collection("pages").get(),
    db.collection("categories").get(),
    db.collection("collections").get(),
  ]);
  const texts = new Set<string>();
  for (const doc of [...pages.docs, ...categories.docs, ...collections.docs]) {
    contentTexts(doc.data(), "", texts);
  }
  return [...texts];
}

/**
 * Translates the team's content that has no Arabic yet (the site's own text
 * is in the code's catalogue) and stores it for Arabic pages.
 */
export async function translateSiteContent(): Promise<{ added: number; missing: number }> {
  const ref = siteTranslationsRef("ar");
  const existing = ((await ref.get()).get("entries") as Record<string, string> | undefined) ?? {};
  const known = catalogueFor("ar");
  const missing = (await collectSiteTexts()).filter((t) => !(t in existing) && !(t in known));
  let added = 0;
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    const translated = await translateTextsToArabic(batch);
    if (Object.keys(translated).length === 0) continue;
    // Merged per batch (a long run that stops halfway keeps what it did). Keys are
    // English text, so they're written as map keys with set-merge, never as field paths.
    await ref.set({ entries: translated, updatedAt: new Date() }, { merge: true });
    added += Object.keys(translated).length;
  }
  if (added > 0) invalidate("translations");
  return { added, missing: missing.length };
}

/** After a back office save: translate the new copy once the response is sent. */
export function translateSiteContentLater(): void {
  try {
    after(async () => {
      try {
        await translateSiteContent();
      } catch (error) {
        logger.warn("ai.site_translation_failed", {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    });
  } catch {
    // Outside a request (scripts, tests): nothing to schedule.
  }
}

/** The Arabic for a product of Texora's own catalogue (no merchant draft), from its English. */
async function translateHouseProduct(product: Product): Promise<ProductTranslation> {
  const source = {
    name: product.name,
    description: product.description,
    highlights: [],
    fitNotes: product.details.fitNotes ?? "",
    modelInfo: product.details.modelInfo ?? "",
    colors: Object.fromEntries(product.colors.map((c) => [c.code, c.name])),
    seo: { title: product.seo.title ?? "", description: product.seo.description ?? "" },
  };
  const ar = await translateProductToArabic(source);
  return {
    name: ar.name,
    description: ar.description,
    ...(ar.fitNotes ? { fitNotes: ar.fitNotes } : {}),
    ...(ar.modelInfo ? { modelInfo: ar.modelInfo } : {}),
    colors: ar.colors,
    ...(ar.seo.title ? { seo: ar.seo } : {}),
  };
}

/**
 * Gives every live product without Arabic its translation: merchant products
 * through their draft (so the merchant sees and can edit it), Texora's own
 * products directly. Products that already have Arabic are left alone.
 */
export async function translateProducts(
  options: { limit?: number } = {},
): Promise<{ translated: number; failed: number; remaining: number }> {
  const { db } = getFirebaseAdmin();
  const snap = await db.collection("products").get();
  const todo = snap.docs
    .map((d) => parseSnapshot(productSchema, d))
    .filter((p): p is Product => p !== null && !p.i18n?.ar && p.status !== "archived");
  const batch = todo.slice(0, options.limit ?? todo.length);
  let translated = 0;
  let failed = 0;
  for (const product of batch) {
    try {
      let arabic: ProductTranslation | null;
      if (product.shopId) {
        const draftSnap = await db.collection("productDrafts").doc(product.id).get();
        if (!draftSnap.exists) continue;
        await refreshDraftTranslation({ id: product.id, data: draftSnap.get("data") });
        const data = productDraftDataSchema.parse(
          (await db.collection("productDrafts").doc(product.id).get()).get("data"),
        );
        arabic = storefrontTranslation(data);
      } else {
        arabic = await translateHouseProduct(product);
      }
      if (!arabic) continue;
      await db.collection("products").doc(product.id).update({ "i18n.ar": arabic });
      translated += 1;
    } catch (error) {
      failed += 1;
      logger.warn("ai.product_translation_failed", {
        productId: product.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  if (translated > 0) invalidate("products");
  return { translated, failed, remaining: todo.length - translated };
}
