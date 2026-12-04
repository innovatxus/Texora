import "server-only";
import { ActionError } from "@/lib/actions/run-action";
import {
  buildKeywordMessages,
  buildMessages,
  buildSeoMessages,
  parseKeywords,
  parseSeo,
  parseSuggestions,
  type AiTextField,
  type ProductFacts,
  type SeoSuggestion,
  type VisionMessage,
} from "./product-text";

/** Override with CHATGPT_MODEL; a small, fast model is plenty for short copy. */
const DEFAULT_MODEL = "gpt-4o-mini";

/**
 * One JSON chat request to OpenAI with CHATGPT_API_KEY. The key stays on the
 * server; merchants only see the suggestions.
 */
async function chatJson(
  messages: ReturnType<typeof buildMessages> | VisionMessage[],
  timeoutMs = 25_000,
): Promise<string> {
  const key = process.env.CHATGPT_API_KEY;
  if (!key) throw new ActionError("conflict", "AI suggestions aren't set up yet.");
  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.CHATGPT_MODEL || DEFAULT_MODEL,
        messages,
        response_format: { type: "json_object" },
        temperature: 0.7,
        max_tokens: 800,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ActionError("conflict", "The AI didn't answer in time. Try again.");
  }
  if (!response.ok) {
    console.error(`AI suggestion failed: ${response.status}`);
    throw new ActionError(
      "conflict",
      "AI suggestions aren't available right now. Try again later.",
    );
  }
  const body = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return body.choices?.[0]?.message?.content ?? "";
}

const NOTHING_GOOD = "The AI didn't have a good suggestion. Add more details and try again.";

/** Three suggestions (or corrections of what's there) for one product text field. */
export async function suggestProductText(
  field: AiTextField,
  current: string,
  facts: ProductFacts,
): Promise<string[]> {
  const suggestions = parseSuggestions(field, await chatJson(buildMessages(field, current, facts)));
  if (suggestions.length === 0) throw new ActionError("conflict", NOTHING_GOOD);
  return suggestions;
}

/** Search keywords from the product facts and photos (data URLs). */
export async function generateProductKeywords(
  facts: ProductFacts,
  photos: readonly string[],
  timeoutMs?: number,
): Promise<string[]> {
  const keywords = parseKeywords(await chatJson(buildKeywordMessages(facts, photos), timeoutMs));
  if (keywords.length === 0) throw new ActionError("conflict", NOTHING_GOOD);
  return keywords;
}

/** A search title, description and keywords for the product. */
export async function suggestProductSeo(
  facts: ProductFacts,
  current?: SeoSuggestion,
): Promise<SeoSuggestion> {
  const seo = parseSeo(await chatJson(buildSeoMessages(facts, current)));
  if (!seo) throw new ActionError("conflict", NOTHING_GOOD);
  return seo;
}
