import "server-only";
import { translationSourceHash } from "@/lib/ai/product-translation";
import { translateProductToArabic } from "@/lib/ai/suggest";
import { ActionError } from "@/lib/actions/run-action";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { logger } from "@/lib/observability/logger";
import { productDraftDataSchema, type DraftTranslation } from "@/lib/validation/merchant";
import { translationSource } from "./translation-source";

const draftRef = (id: string) => getFirebaseAdmin().db.collection("productDrafts").doc(id);

/**
 * Writes the Arabic text with AI and stores it on the draft (without bumping
 * its version, so an open editor keeps saving). Skipped when the merchant
 * wrote the Arabic themselves or it already matches the English, unless
 * `force` (the merchant asked for a fresh AI translation).
 */
export async function refreshDraftTranslation(
  draft: { id: string; data: unknown },
  options: {
    /** The editor's latest details, which autosave may not have stored yet. */
    editing?: unknown;
    force?: boolean;
    timeoutMs?: number;
  } = {},
): Promise<DraftTranslation | null> {
  const parsed = productDraftDataSchema.safeParse(options.editing ?? draft.data);
  if (!parsed.success) throw new ActionError("conflict", "Save your changes and try again.");
  const data = parsed.data;
  if (!data.name.trim()) {
    if (options.force) throw new ActionError("conflict", "Add a product name first.");
    return null;
  }
  const existing = data.translations?.ar;
  const source = translationSource(data);
  const hash = translationSourceHash(source);
  if (!options.force && (existing?.editedByMerchant || existing?.sourceHash === hash)) {
    return existing ?? null;
  }
  const { timeoutMs } = options;
  const arabic = await translateProductToArabic(source, timeoutMs);
  const translation: DraftTranslation = { ...arabic, sourceHash: hash, editedByMerchant: false };
  await draftRef(draft.id).update({ "data.translations.ar": translation });
  return translation;
}

/** On submit: translate, but never block submitting if the AI is unavailable. */
export async function refreshDraftTranslationQuietly(draft: { id: string; data: unknown }) {
  try {
    await refreshDraftTranslation(draft, { timeoutMs: 30_000 });
  } catch (error) {
    logger.warn("ai.translation_failed", {
      productId: draft.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
