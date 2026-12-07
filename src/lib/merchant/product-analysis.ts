import "server-only";
import { ActionError } from "@/lib/actions/run-action";
import { ALL_CATEGORY_CONFIGS } from "@/config/product-attributes";
import type { AnalysisPhoto, ProductAnalysis } from "@/lib/ai/product-analysis";
import { analyzeProduct } from "@/lib/ai/suggest";
import { productDraftDataSchema, type ProductDraftData } from "@/lib/validation/merchant";
import { photoDataUrls, storeDraftKeywords } from "./product-keywords";

/** How many photos the analysis studies: every colour's main photo first, then extra angles. */
const ANALYSIS_PHOTOS_MAX = 6;

/** The photos to study, in order: main photo of each colour, then the second, third… */
export function analysisPhotoRefs(
  data: ProductDraftData,
  max = ANALYSIS_PHOTOS_MAX,
): Array<Omit<AnalysisPhoto, "url"> & { url: string }> {
  const refs: Array<Omit<AnalysisPhoto, "url"> & { url: string }> = [];
  const longest = Math.max(0, ...data.colors.map((c) => c.images.length));
  for (let index = 0; index < longest && refs.length < max; index++) {
    for (const color of data.colors) {
      const image = color.images[index];
      if (image && refs.length < max) {
        refs.push({ colorCode: color.code, mediaId: image.mediaId, index, url: image.url });
      }
    }
  }
  return refs;
}

/**
 * Studies the product's photos with everything the merchant has entered and
 * returns what the AI proposes for each field. The search keywords from the
 * same run are stored straight away: they're always written by AI.
 */
export async function analyzeDraft(
  draft: { id: string; vendorId: string; shopId: string; data: unknown },
  /** The editor's latest details, which autosave may not have stored yet. */
  editing?: unknown,
): Promise<ProductAnalysis> {
  const parsed = productDraftDataSchema.safeParse(editing ?? draft.data);
  if (!parsed.success) throw new ActionError("conflict", "Save your changes and try again.");
  const data = parsed.data;
  const refs = analysisPhotoRefs(data);
  if (refs.length === 0) throw new ActionError("conflict", "Add a photo first.");

  const urls = await photoDataUrls(
    draft.vendorId,
    draft.shopId,
    refs.map((r) => r.url),
  );
  const photos: AnalysisPhoto[] = refs.flatMap((ref, i) => {
    const url = urls[i];
    return url ? [{ ...ref, url }] : [];
  });
  if (photos.length === 0) {
    throw new ActionError(
      "conflict",
      "We couldn't read your photos yet. Wait for the uploads to finish and try again.",
    );
  }

  const analysis = await analyzeProduct({ data, categories: ALL_CATEGORY_CONFIGS, photos });
  if (analysis.keywords.length > 0) await storeDraftKeywords(draft.id, analysis.keywords);
  return analysis;
}
