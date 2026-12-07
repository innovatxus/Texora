/**
 * Which Arabic text a product publishes, from its draft. Pure, so the rules
 * are unit tested (the AI call is in product-translation.ts).
 */
import { translationSourceHash, type ProductTextSource } from "@/lib/ai/product-translation";
import type { ProductTranslation } from "@/lib/validation/catalog";
import type { DraftTranslation, ProductDraftData } from "@/lib/validation/merchant";
import { highlightsAsProse, smoothProse } from "@/lib/format/prose";

/** The English the Arabic is made from. */
export function translationSource(data: ProductDraftData): ProductTextSource {
  return {
    name: data.name.trim(),
    description: data.description.trim(),
    highlights: data.highlights.map((h) => h.trim()).filter(Boolean),
    fitNotes: data.details.fitNotes.trim(),
    modelInfo: data.details.modelInfo.trim(),
    colors: Object.fromEntries(
      data.colors.filter((c) => c.name.trim()).map((c) => [c.code, c.name.trim()]),
    ),
    seo: { title: data.seo.title.trim(), description: data.seo.description.trim() },
  };
}

/**
 * The Arabic to publish: the merchant's own, or the AI's while it still
 * matches the English. A stale AI translation is left out, so shoppers see
 * the current English rather than an old Arabic.
 */
export function currentTranslation(data: ProductDraftData): DraftTranslation | null {
  const ar = data.translations?.ar;
  if (!ar?.name.trim()) return null;
  if (ar.editedByMerchant) return ar;
  return ar.sourceHash === translationSourceHash(translationSource(data)) ? ar : null;
}

/** The Arabic as the storefront stores it: highlights join the description, like the English. */
export function storefrontTranslation(data: ProductDraftData): ProductTranslation | null {
  const ar = currentTranslation(data);
  if (!ar) return null;
  const colors = Object.fromEntries(
    data.colors.flatMap((c) => {
      const name = ar.colors[c.code]?.trim();
      return name ? [[c.code, name]] : [];
    }),
  );
  return {
    name: ar.name.trim(),
    description: [smoothProse(ar.description.trim()), highlightsAsProse(ar.highlights)]
      .filter(Boolean)
      .join("\n\n"),
    ...(ar.fitNotes.trim() ? { fitNotes: ar.fitNotes.trim() } : {}),
    ...(ar.modelInfo.trim() ? { modelInfo: ar.modelInfo.trim() } : {}),
    colors,
    ...(ar.seo.title.trim() || ar.seo.description.trim()
      ? {
          seo: {
            title: ar.seo.title.trim().slice(0, 70),
            description: ar.seo.description.trim().slice(0, 160),
          },
        }
      : {}),
  };
}
