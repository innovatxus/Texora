/**
 * Product copy as smooth, punctuated sentences: bullet or numbered lines
 * ("• Fine pleats", "- Wrap neck", "1. Midi length") become sentences that
 * end with a full stop, in one flowing paragraph. Paragraphs without bullets
 * keep their words (line breaks inside them become spaces).
 */
const BULLET = /^\s*(?:[•●▪◦‣∙·*–—-]|\d+[.)])\s+/;
const ENDS = /[.!?؟…:"”»)]$/;

/** A sentence with a full stop (Arabic too: "." reads naturally in both). */
const sentence = (line: string) => {
  const text = line.trim().replace(/\s+/g, " ");
  if (!text) return "";
  const capped = /^[a-z]/.test(text) ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  return ENDS.test(capped) ? capped : `${capped}.`;
};

export function smoothProse(text: string): string {
  return text
    .split(/\r?\n\s*\n/)
    .map((block) => {
      const lines = block.split(/\r?\n/).filter((l) => l.trim());
      if (!lines.some((l) => BULLET.test(l))) return lines.map((l) => l.trim()).join(" ");
      return lines.map((l) => sentence(l.replace(BULLET, ""))).join(" ");
    })
    .filter(Boolean)
    .join("\n\n");
}

/** Highlights as one paragraph of sentences, to follow a description. */
export function highlightsAsProse(highlights: readonly string[]): string {
  return highlights
    .map((h) => h.trim())
    .filter(Boolean)
    .map(sentence)
    .join(" ");
}
