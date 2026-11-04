"use server";

import { z } from "zod";
import { ActionError, runAction } from "@/lib/actions/run-action";
import { AI_TEXT_FIELDS, type AiTextField } from "@/lib/ai/product-text";
import { suggestProductSeo, suggestProductText } from "@/lib/ai/suggest";
import { consumeRateLimit } from "@/lib/security/rate-limit";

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

/** Three AI suggestions for a product text field, correcting what the merchant wrote. */
export async function suggestProductTextAction(input: unknown) {
  return runAction(input, {
    schema: z.object({
      field: z.enum(Object.keys(AI_TEXT_FIELDS) as [AiTextField, ...AiTextField[]]),
      current: z.string().max(4000),
      facts,
    }),
    access: { permission: "vendor.catalog.write" },
    handler: async ({ field, current, facts: product }, { session }) => {
      await allowAi(session?.vendorId);
      return { suggestions: await suggestProductText(field, current, product) };
    },
  });
}

/** An AI search title, description and keywords for a product, correcting any the merchant wrote. */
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
    }),
    access: { permission: "vendor.catalog.write" },
    handler: async ({ facts: product, current }, { session }) => {
      await allowAi(session?.vendorId);
      return suggestProductSeo(product, current);
    },
  });
}
