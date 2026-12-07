/**
 * Editor problems in the portal's language. The checks build English
 * sentences with names and counts in them ("Price every variant you make
 * (2 missing)"); this finds the parts and translates the sentence whole, so
 * Arabic gets its own word order. Anything else is translated as written.
 */
import type { Translator } from "@/i18n/translate";

const PATTERNS: ReadonlyArray<
  [RegExp, string, (m: RegExpMatchArray, t: Translator) => Record<string, string | number>]
> = [
  [
    /^Use a colour like #1F2A44 for (.*)$/,
    "Use a colour like #1F2A44 for {colour}",
    (m, t) => ({ colour: t(m[1]) }),
  ],
  [
    /^Price every variant you make \((\d+) missing\)$/,
    "Price every variant you make ({count} missing)",
    (m) => ({ count: Number(m[1]) }),
  ],
  [
    /^Fill in the required attribute: (.*)$/,
    "Fill in the required attribute: {attribute}",
    (m, t) => ({ attribute: t(m[1]) }),
  ],
  [
    /^Choose (.*) from the list$/,
    "Choose {attribute} from the list",
    (m, t) => ({ attribute: t(m[1]) }),
  ],
  [
    /^Add at least one image to (.*)$/,
    "Add at least one image to {colour}",
    (m, t) => ({ colour: t(m[1]) }),
  ],
  [
    /^Add alt text to (\d+) images? of (.*)$/,
    "Add alt text to {count} images of {colour}",
    (m, t) => ({ count: Number(m[1]), colour: t(m[2]) }),
  ],
];

export function problemText(t: Translator, message: string): string {
  for (const [rx, template, values] of PATTERNS) {
    const m = message.match(rx);
    if (m) return t(template, values(m, t));
  }
  return t(message);
}
