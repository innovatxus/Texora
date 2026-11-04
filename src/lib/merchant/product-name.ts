/**
 * Spelling help for product names. Words that are one or two letters away
 * from a word we expect in a fashion product name ("Hoddie", "Sweatshrit")
 * are offered corrected; words we don't recognise and that aren't close to
 * one (brand names, made-up colour names) are left alone. It only suggests:
 * the merchant can keep their own spelling.
 */
import { productNameWords, titleCase } from "@/config/product-names";

/** Common ways of writing a word that edit distance can't catch. */
const COMMON_MISTAKES: Readonly<Record<string, string>> = {
  tshirt: "t-shirt",
  tshirts: "t-shirts",
  teeshirt: "t-shirt",
  hoody: "hoodie",
  hoodi: "hoodie",
  hodie: "hoodie",
  zipup: "zip-up",
  zipper: "zip",
  halfzip: "half-zip",
  quarterzip: "quarter-zip",
  galabeya: "jalabiya",
  galabia: "jalabiya",
  gallabiya: "jalabiya",
  jalabia: "jalabiya",
  abaiya: "abaya",
  abayah: "abaya",
  caftan: "kaftan",
  trouser: "trousers",
  pant: "pants",
  jean: "jeans",
  jeanz: "jeans",
  sneaker: "sneakers",
};

export interface NameCorrection {
  from: string;
  to: string;
}

export interface NameCheck {
  /** The whole name with every correction applied; null when nothing needs changing. */
  suggestion: string | null;
  corrections: NameCorrection[];
}

let vocabulary: { words: Set<string>; list: string[] } | null = null;
function words() {
  if (!vocabulary) {
    const set = productNameWords();
    for (const fixed of Object.values(COMMON_MISTAKES)) {
      for (const part of fixed.split("-")) if (part.length > 1) set.add(part);
    }
    // Plurals of the names we know count as spelled right too.
    for (const word of [...set]) set.add(word.endsWith("s") ? word : `${word}s`);
    set.add("crewneck");
    set.add("jumper");
    vocabulary = { words: set, list: [...set] };
  }
  return vocabulary;
}

/** Damerau–Levenshtein distance (swapped neighbours count as one edit), stopping above `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  // One flat table of (a.length + 1) × (b.length + 1) cells.
  const width = b.length + 1;
  const cells = new Array<number>((a.length + 1) * width).fill(0);
  const at = (i: number, j: number) => cells[i * width + j] ?? 0;
  for (let i = 0; i <= a.length; i++) {
    for (let j = 0; j <= b.length; j++) {
      if (i === 0 || j === 0) {
        cells[i * width + j] = i + j;
        continue;
      }
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, at(i - 2, j - 2) + 1);
      }
      cells[i * width + j] = best;
    }
  }
  return at(a.length, b.length);
}

/** The closest known word, or null when the word is known or nothing is close enough. */
export function correctWord(word: string): string | null {
  const lower = word.toLowerCase();
  const mistake = COMMON_MISTAKES[lower];
  if (mistake) return mistake;
  const { words: known, list } = words();
  if (lower.length < 3 || known.has(lower)) return null;
  // Short words allow one slip; longer ones two.
  const max = lower.length <= 5 ? 1 : 2;
  let best: string | null = null;
  let bestScore = Infinity;
  for (const candidate of list) {
    const distance = editDistance(lower, candidate, max);
    if (distance > max) continue;
    // Prefer the same first letter, then the closer length, when distances tie.
    const score =
      distance * 10 +
      (candidate[0] === lower[0] ? 0 : 5) +
      Math.abs(candidate.length - lower.length);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

/** Writes the correction in the same case as the merchant's word. */
function matchCase(original: string, fixed: string): string {
  if (original.length > 1 && original === original.toUpperCase()) return fixed.toUpperCase();
  if (original[0] === original[0]?.toUpperCase()) return titleCase(fixed);
  return fixed;
}

/** Checks each word of a product name and suggests the corrected name. */
export function checkProductName(name: string): NameCheck {
  const corrections: NameCorrection[] = [];
  const fixed = name.replace(/[A-Za-z]+/g, (word, offset: number, whole: string) => {
    // The "s" of "Men's" isn't a word of its own.
    const before = whole[offset - 1];
    if (before === "'" || before === "’") return word;
    const correction = correctWord(word);
    if (!correction) return word;
    const replacement = matchCase(word, correction);
    corrections.push({ from: word, to: replacement });
    return replacement;
  });
  return { suggestion: corrections.length ? fixed : null, corrections };
}
