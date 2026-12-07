import "server-only";
import { ActionError } from "@/lib/actions/run-action";
import {
  ANALYSIS_SCHEMA,
  DEFAULT_VISION_MODEL,
  buildAnalysisMessages,
  parseAnalysis,
  type ProductAnalysis,
} from "./product-analysis";
import {
  buildTextsMessages,
  buildTranslationMessages,
  parseTexts,
  parseTranslation,
  TEXTS_SCHEMA,
  TRANSLATION_SCHEMA,
  type ProductTextArabic,
  type ProductTextSource,
} from "./product-translation";
import {
  buildKeywordMessages,
  buildMessages,
  buildSeoMessages,
  parseKeywords,
  parseSeo,
  parseSuggestions,
  withPhotos,
  type AiTextField,
  type ProductFacts,
  type SeoSuggestion,
  type VisionMessage,
} from "./product-text";

/** Text suggestions. Override with CHATGPT_MODEL. */
const textModel = () => process.env.CHATGPT_MODEL || DEFAULT_VISION_MODEL;
/** Anything that looks at photos. Override with CHATGPT_VISION_MODEL. */
const visionModel = () =>
  process.env.CHATGPT_VISION_MODEL || process.env.CHATGPT_MODEL || DEFAULT_VISION_MODEL;

/** GPT-5 and o-series models reason first: they take different parameters. */
const reasons = (model: string) => /^(gpt-5|o\d)/.test(model);

interface ChatOptions {
  model: string;
  /** Strict structured output; without it, any JSON object. */
  schema?: { name: string; strict: boolean; schema: object };
  timeoutMs?: number;
  maxTokens?: number;
  /** How hard a reasoning model thinks first. */
  effort?: "low" | "medium";
}

/**
 * One JSON chat request to OpenAI with CHATGPT_API_KEY. The key stays on the
 * server; merchants only see the suggestions.
 */
async function chatJson(
  messages: ReturnType<typeof buildMessages> | VisionMessage[],
  { model, schema, timeoutMs = 25_000, maxTokens = 800, effort = "low" }: ChatOptions,
): Promise<string> {
  const key = process.env.CHATGPT_API_KEY;
  if (!key) throw new ActionError("conflict", "AI suggestions aren't set up yet.");
  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        response_format: schema
          ? { type: "json_schema", json_schema: schema }
          : { type: "json_object" },
        // Reasoning models spend some tokens thinking, so they get more room.
        ...(reasons(model)
          ? { reasoning_effort: effort, max_completion_tokens: maxTokens * 4 }
          : { temperature: 0.7, max_tokens: maxTokens }),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ActionError("conflict", "The AI didn't answer in time. Try again.");
  }
  if (!response.ok) {
    console.error(`AI request failed: ${response.status} (${model})`);
    throw new ActionError(
      "conflict",
      "AI suggestions aren't available right now. Try again later.",
    );
  }
  const body = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return body.choices?.[0]?.message?.content ?? "";
}

const NOTHING_GOOD = "The AI didn't have a good suggestion. Add more details and try again.";

/**
 * Three suggestions (or corrections of what's there) for one product text
 * field, looking at the product's photos (data URLs) when there are any.
 */
export async function suggestProductText(
  field: AiTextField,
  current: string,
  facts: ProductFacts,
  photos: readonly string[] = [],
): Promise<string[]> {
  const messages = withPhotos(buildMessages(field, current, facts), photos);
  const raw = await chatJson(messages, {
    model: photos.length ? visionModel() : textModel(),
    timeoutMs: photos.length ? 45_000 : 25_000,
    // Looking closely at the photos is what makes suggestions accurate.
    ...(photos.length ? { effort: "medium" as const } : {}),
  });
  const suggestions = parseSuggestions(field, raw);
  if (suggestions.length === 0) throw new ActionError("conflict", NOTHING_GOOD);
  return suggestions;
}

/** Search keywords from the product facts and photos (data URLs). */
export async function generateProductKeywords(
  facts: ProductFacts,
  photos: readonly string[],
  timeoutMs?: number,
): Promise<string[]> {
  const raw = await chatJson(buildKeywordMessages(facts, photos), {
    model: visionModel(),
    ...(timeoutMs ? { timeoutMs } : {}),
  });
  const keywords = parseKeywords(raw);
  if (keywords.length === 0) throw new ActionError("conflict", NOTHING_GOOD);
  return keywords;
}

/** The product's text in Egyptian Arabic, for Arabic shoppers. */
export async function translateProductToArabic(
  source: ProductTextSource,
  timeoutMs = 40_000,
): Promise<ProductTextArabic> {
  const raw = await chatJson(buildTranslationMessages(source), {
    model: textModel(),
    schema: TRANSLATION_SCHEMA,
    timeoutMs,
    maxTokens: 2000,
  });
  const arabic = parseTranslation(raw, source);
  if (!arabic)
    throw new ActionError("conflict", "The AI couldn't translate this product. Try again.");
  return arabic;
}

/** Short site texts (banners, names, labels) in Egyptian Arabic, English → Arabic. */
export async function translateTextsToArabic(
  texts: readonly string[],
): Promise<Record<string, string>> {
  if (texts.length === 0) return {};
  const raw = await chatJson(buildTextsMessages(texts), {
    model: textModel(),
    schema: TEXTS_SCHEMA,
    timeoutMs: 60_000,
    maxTokens: 4000,
  });
  return parseTexts(raw, texts);
}

/** A search title, description and keywords for the product, from its details and photos. */
export async function suggestProductSeo(
  facts: ProductFacts,
  current?: SeoSuggestion,
  photos: readonly string[] = [],
): Promise<SeoSuggestion> {
  const messages = withPhotos(buildSeoMessages(facts, current), photos);
  const seo = parseSeo(
    await chatJson(messages, {
      model: photos.length ? visionModel() : textModel(),
      timeoutMs: photos.length ? 40_000 : 25_000,
    }),
  );
  if (!seo) throw new ActionError("conflict", NOTHING_GOOD);
  return seo;
}

/** Studies the photos with the merchant's details and proposes every field (see product-analysis). */
export async function analyzeProduct(
  input: Parameters<typeof buildAnalysisMessages>[0],
): Promise<ProductAnalysis> {
  const raw = await chatJson(buildAnalysisMessages(input), {
    model: visionModel(),
    schema: ANALYSIS_SCHEMA,
    timeoutMs: 90_000,
    maxTokens: 1500,
    // Cataloguing from photos is worth a closer look.
    effort: "medium",
  });
  const analysis = parseAnalysis(raw, input);
  if (!analysis) {
    throw new ActionError(
      "conflict",
      "The AI couldn't make out this product. Try clearer photos or add a few details.",
    );
  }
  return analysis;
}
