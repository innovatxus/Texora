/**
 * Swaps the text in site content (CMS modules, categories, collections) for
 * its translation. Pure, so it is unit tested; the translations themselves
 * come from catalogue.ts.
 */
import type { Translator } from "@/i18n/translate";

/** Fields that hold words a shopper reads (never ids, links, codes or images). */
export const CONTENT_TEXT_KEYS: ReadonlySet<string> = new Set([
  "eyebrow",
  "headline",
  "body",
  "message",
  "heading",
  "subheading",
  "label",
  "title",
  "alt",
  "accent",
  "name",
  "description",
  "caption",
]);

/** A copy of `value` with every text field translated (deeply; arrays and objects alike). */
export function translateFields<T>(value: T, t: Translator, key = ""): T {
  if (typeof value === "string") {
    return (CONTENT_TEXT_KEYS.has(key) && value.trim() ? t(value) : value) as T;
  }
  if (Array.isArray(value)) return value.map((v) => translateFields(v, t, key)) as T;
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        translateFields(v, t, k),
      ]),
    ) as T;
  }
  return value;
}

/** Every text in some content, for translating (the same fields translateFields swaps). */
export function contentTexts(value: unknown, key = "", out = new Set<string>()): Set<string> {
  if (typeof value === "string") {
    if (CONTENT_TEXT_KEYS.has(key) && /[A-Za-z]{2,}/.test(value)) out.add(value.trim());
  } else if (Array.isArray(value)) {
    for (const v of value) contentTexts(v, key, out);
  } else if (value && typeof value === "object" && !(value instanceof Date)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) contentTexts(v, k, out);
  }
  return out;
}
