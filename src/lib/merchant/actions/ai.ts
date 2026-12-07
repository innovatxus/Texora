"use server";

import { z } from "zod";
import { ActionError, runAction } from "@/lib/actions/run-action";
import { AI_TEXT_FIELDS, type AiTextField } from "@/lib/ai/product-text";
import { suggestProductSeo, suggestProductText } from "@/lib/ai/suggest";
import { analyzeDraft } from "../product-analysis";
import { photoUrlsFor, readablePhotos, refreshDraftKeywords } from "../product-keywords";
import { getOwnedDraftRecord } from "../product-service";
import { refreshDraftTranslation } from "../product-translation";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { productDraftDataSchema } from "@/lib/validation/merchant";

const facts = z.object({
  name: z.string().max(200),
  description: z.string().max(4000),
  categoryKey: z.string().max(120),
  attributes: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
  composition: z
    .array(z.object({ material: z.string().max(40), percent: z.number().int().min(0).max(100) }))
    .max(8),
  colours: z.array(z.string().max(40)).max(30),
  highlights: z.array(z.string().max(200)).max(10),
  fitNotes: z.string().max(500),
});

async function allowAi(vendorId: string | null | undefined) {
  if (!vendorId) throw new ActionError("forbidden", "You don't have a merchant account");
  if (!(await consumeRateLimit("aiSuggest", vendorId)).allowed) {
    throw new ActionError(
      "limit_exceeded",
      "That's a lot of AI suggestions. Try again in an hour.",
    );
  }
}

/** The merchant's own draft and its current photos (as data URLs) for the AI. */
async function draftPhotos(
  session: Parameters<typeof getOwnedDraftRecord>[0]["session"],
  vendorId: string,
  productId: string,
  data: unknown,
  max: number,
): Promise<string[]> {
  const draft = await getOwnedDraftRecord({ session, vendorId }, productId);
  const parsed = productDraftDataSchema.safeParse(data ?? draft.data);
  if (!parsed.success) return [];
  return readablePhotos(draft.vendorId, draft.shopId, photoUrlsFor(parsed.data, max));
}

/** Nothing to go on: no photos and no details. The AI would only make something up. */
function nothingToGoOn(product: z.infer<typeof facts>, photos: readonly string[]): boolean {
  return (
    photos.length === 0 &&
    !product.name.trim() &&
    !product.description.trim() &&
    !product.categoryKey &&
    Object.keys(product.attributes).length === 0
  );
}
const NEED_SOMETHING =
  "Add a photo (or a name and category) first, so the AI knows what you're selling.";

/** How many photos a single suggestion studies. */
const SUGGEST_PHOTOS = 3;

/**
 * Three AI suggestions for a product text field, correcting what the merchant
 * wrote. With the product id, the AI also looks at the product's photos.
 */
export async function suggestProductTextAction(input: unknown) {
  return runAction(input, {
    schema: z.object({
      field: z.enum(Object.keys(AI_TEXT_FIELDS) as [AiTextField, ...AiTextField[]]),
      current: z.string().max(4000),
      facts,
      productId: z.string().min(1).max(128).optional(),
      data: z.unknown().optional(),
    }),
    access: { permission: "vendor.catalog.write" },
    handler: async ({ field, current, facts: product, productId, data }, { session }) => {
      const vendorId = session?.vendorId;
      await allowAi(vendorId);
      const photos =
        productId && session && vendorId
          ? await draftPhotos(session, vendorId, productId, data, SUGGEST_PHOTOS)
          : [];
      if (nothingToGoOn(product, photos)) throw new ActionError("conflict", NEED_SOMETHING);
      return { suggestions: await suggestProductText(field, current, product, photos) };
    },
  });
}

/**
 * "Fill from photos": the AI studies the photos with everything entered so
 * far and proposes every field it can, plus where the details disagree with
 * the photos. The editor fills empty fields and offers the rest as changes.
 */
export async function analyzeProductAction(input: unknown) {
  return runAction(input, {
    schema: z.object({ productId: z.string().min(1).max(128), data: z.unknown() }),
    access: { permission: "vendor.catalog.write" },
    handler: async ({ productId, data }, { session }) => {
      const vendorId = session?.vendorId;
      if (!session || !vendorId)
        throw new ActionError("forbidden", "You don't have a merchant account");
      await allowAi(vendorId);
      const draft = await getOwnedDraftRecord({ session, vendorId }, productId);
      return { analysis: await analyzeDraft(draft, data) };
    },
  });
}

/**
 * Rewrites a product's search keywords with AI from its saved details and
 * photos, stores them, and returns them. Keywords are only ever set this way.
 */
export async function refreshProductKeywordsAction(input: unknown) {
  return runAction(input, {
    schema: z.object({ productId: z.string().min(1).max(128), data: z.unknown() }),
    access: { permission: "vendor.catalog.write" },
    handler: async ({ productId, data }, { session }) => {
      const vendorId = session?.vendorId;
      if (!session || !vendorId)
        throw new ActionError("forbidden", "You don't have a merchant account");
      await allowAi(vendorId);
      const draft = await getOwnedDraftRecord({ session, vendorId }, productId);
      return { keywords: await refreshDraftKeywords(draft, data) };
    },
  });
}

/**
 * The product's Arabic text, written now by the AI from the editor's latest
 * English (replacing any Arabic the merchant edited, which they asked for).
 * Stored on the draft and returned for the editor.
 */
export async function translateProductAction(input: unknown) {
  return runAction(input, {
    schema: z.object({ productId: z.string().min(1).max(128), data: z.unknown() }),
    access: { permission: "vendor.catalog.write" },
    handler: async ({ productId, data }, { session }) => {
      const vendorId = session?.vendorId;
      if (!session || !vendorId)
        throw new ActionError("forbidden", "You don't have a merchant account");
      await allowAi(vendorId);
      const draft = await getOwnedDraftRecord({ session, vendorId }, productId);
      const translation = await refreshDraftTranslation(draft, { editing: data, force: true });
      if (!translation) throw new ActionError("conflict", "Add a product name first.");
      return { translation };
    },
  });
}

/**
 * An AI search title, description and keywords for a product, correcting any
 * the merchant wrote. With the product id, the AI also looks at the photos.
 */
export async function suggestProductSeoAction(input: unknown) {
  return runAction(input, {
    schema: z.object({
      facts,
      current: z
        .object({
          title: z.string().max(200),
          description: z.string().max(400),
          keywords: z.array(z.string().max(60)).max(20),
        })
        .optional(),
      productId: z.string().min(1).max(128).optional(),
      data: z.unknown().optional(),
    }),
    access: { permission: "vendor.catalog.write" },
    handler: async ({ facts: product, current, productId, data }, { session }) => {
      const vendorId = session?.vendorId;
      await allowAi(vendorId);
      const photos =
        productId && session && vendorId
          ? await draftPhotos(session, vendorId, productId, data, SUGGEST_PHOTOS)
          : [];
      if (nothingToGoOn(product, photos)) throw new ActionError("conflict", NEED_SOMETHING);
      return suggestProductSeo(product, current, photos);
    },
  });
}
