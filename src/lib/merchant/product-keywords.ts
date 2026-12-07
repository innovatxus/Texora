import "server-only";
import { ActionError } from "@/lib/actions/run-action";
import { factsFromDraft } from "@/lib/ai/product-text";
import { generateProductKeywords } from "@/lib/ai/suggest";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { logger } from "@/lib/observability/logger";
import { productDraftDataSchema, type ProductDraftData } from "@/lib/validation/merchant";
import { mediaPath } from "./media/media-service";

/** How many photos the AI looks at: the main photo of each colour first. */
const PHOTOS_MAX = 4;
const MEDIA_URL =
  /^\/media\/m\/([A-Za-z0-9_-]{1,128})\/([A-Za-z0-9_-]{1,128})\/([0-9a-f-]{36}\.webp)$/;

const draftRef = (id: string) => getFirebaseAdmin().db.collection("productDrafts").doc(id);

/** Main photos first (one per colour), then the rest, up to the limit. */
export function photoUrlsFor(data: ProductDraftData, max = PHOTOS_MAX): string[] {
  const main = data.colors.map((c) => c.images[0]?.url).filter((u): u is string => Boolean(u));
  const rest = data.colors.flatMap((c) => c.images.slice(1).map((i) => i.url));
  return [...new Set([...main, ...rest])].slice(0, max);
}

/**
 * Reads the merchant's own photos from the private bucket as data URLs for
 * the AI. Only this shop's processed photos are read, never anything else in
 * the bucket; unreadable or foreign URLs are skipped.
 */
export async function photoDataUrls(
  vendorId: string,
  shopId: string,
  urls: readonly string[],
): Promise<Array<string | null>> {
  const bucket = getFirebaseAdmin().storage.bucket();
  return Promise.all(
    urls.map(async (url) => {
      const match = MEDIA_URL.exec(url);
      const file = match?.[3];
      if (!match || match[1] !== vendorId || match[2] !== shopId || !file) return null;
      try {
        const [bytes] = await bucket.file(mediaPath(vendorId, shopId, file)).download();
        return `data:image/webp;base64,${bytes.toString("base64")}`;
      } catch (error) {
        logger.warn("ai.photo_unreadable", { error });
        return null;
      }
    }),
  );
}

/** Just the photos that could be read. */
export async function readablePhotos(vendorId: string, shopId: string, urls: readonly string[]) {
  return (await photoDataUrls(vendorId, shopId, urls)).filter((u): u is string => Boolean(u));
}

/**
 * Writes the product's search keywords with AI from what the merchant
 * entered and its photos, and stores them on the draft. Merchants can't type
 * keywords: autosave keeps whatever is stored here. The version isn't bumped,
 * so an open editor keeps saving normally.
 */
export async function refreshDraftKeywords(
  draft: { id: string; vendorId: string; shopId: string; data: unknown },
  /** The editor's latest details, which autosave may not have stored yet. */
  editing?: unknown,
  timeoutMs?: number,
): Promise<string[]> {
  const parsed = productDraftDataSchema.safeParse(editing ?? draft.data);
  if (!parsed.success) throw new ActionError("conflict", "Save your changes and try again.");
  const data = parsed.data;
  if (!data.name.trim() && data.colors.every((c) => c.images.length === 0)) {
    throw new ActionError("conflict", "Add a product name or a photo first.");
  }
  const photos = await readablePhotos(draft.vendorId, draft.shopId, photoUrlsFor(data));
  const keywords = await generateProductKeywords(factsFromDraft(data), photos, timeoutMs);
  await storeDraftKeywords(draft.id, keywords);
  return keywords;
}

/** Stores AI keywords on the draft without bumping its version (autosave keeps them). */
export async function storeDraftKeywords(draftId: string, keywords: readonly string[]) {
  await draftRef(draftId).update({ "data.searchKeywords": keywords });
}

/** On submit: refresh the keywords, but never block submitting if the AI is unavailable. */
export async function refreshDraftKeywordsQuietly(
  draft: Parameters<typeof refreshDraftKeywords>[0],
): Promise<void> {
  try {
    // A slow AI never holds up submitting for long.
    await refreshDraftKeywords(draft, undefined, 12_000);
  } catch (error) {
    logger.warn("ai.keywords_refresh_failed", {
      productId: draft.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
