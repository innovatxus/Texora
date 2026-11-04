/**
 * Colour names merchants use, with the swatch and filter family each one
 * gets, so typing "Navy" shows a navy square straight away. Merchants can
 * still change the swatch for their exact shade.
 */
import type { ColorFamily } from "@/lib/validation/common";

export interface NamedColour {
  name: string;
  hex: string;
  family: ColorFamily;
}

const c = (name: string, hex: string, family: ColorFamily): NamedColour => ({ name, hex, family });

/** The first 16 are offered as one-click colours in the editor. */
export const NAMED_COLOURS: readonly NamedColour[] = [
  c("Black", "#1c1b1a", "black"),
  c("White", "#fbfbf8", "white"),
  c("Ivory", "#f2ece0", "white"),
  c("Beige", "#d9c7a7", "neutral"),
  c("Camel", "#b08a5b", "brown"),
  c("Brown", "#6b4a33", "brown"),
  c("Grey", "#8f8d89", "grey"),
  c("Charcoal", "#3f3f3f", "grey"),
  c("Navy", "#1f2a44", "blue"),
  c("Blue", "#3d64a8", "blue"),
  c("Olive", "#5d5d3b", "green"),
  c("Green", "#3f7a4a", "green"),
  c("Red", "#b3262e", "red"),
  c("Burgundy", "#5e1f2a", "red"),
  c("Pink", "#e8a6b8", "pink"),
  c("Yellow", "#e9c94a", "yellow"),
  c("Off White", "#f4f1e8", "white"),
  c("Cream", "#f3e9d2", "white"),
  c("Ecru", "#e8dfc8", "neutral"),
  c("Oat", "#d8c9ae", "neutral"),
  c("Sand", "#c9b48f", "neutral"),
  c("Stone", "#bdb3a3", "neutral"),
  c("Taupe", "#8b7d6b", "neutral"),
  c("Nude", "#d9b8a0", "neutral"),
  c("Khaki", "#a89a6a", "green"),
  c("Tan", "#c19a6b", "brown"),
  c("Cognac", "#9a5b2e", "brown"),
  c("Chocolate", "#5a3d2b", "brown"),
  c("Coffee", "#6f4e37", "brown"),
  c("Mocha", "#7b5b4b", "brown"),
  c("Light Grey", "#c9c7c3", "grey"),
  c("Heather Grey", "#a7a5a1", "grey"),
  c("Dark Grey", "#5a5957", "grey"),
  c("Silver", "#c0c0c0", "grey"),
  c("Light Blue", "#a9c6e3", "blue"),
  c("Sky Blue", "#87b9e0", "blue"),
  c("Baby Blue", "#b9d6f0", "blue"),
  c("Powder Blue", "#b6cde0", "blue"),
  c("Denim", "#4f6d8f", "blue"),
  c("Light Wash", "#9fb4c9", "blue"),
  c("Mid Wash", "#6f8aa8", "blue"),
  c("Dark Wash", "#2e3f5c", "blue"),
  c("Indigo", "#2e3a63", "blue"),
  c("Chambray", "#7f97b3", "blue"),
  c("Royal Blue", "#2851a3", "blue"),
  c("Cobalt", "#1f4fb3", "blue"),
  c("Teal", "#2a7a7a", "green"),
  c("Turquoise", "#3fb8b0", "green"),
  c("Mint", "#b5e3cc", "green"),
  c("Sage", "#a3ad92", "green"),
  c("Emerald", "#1f7a50", "green"),
  c("Forest", "#2f4a3a", "green"),
  c("Bottle Green", "#1e4d36", "green"),
  c("Lime", "#b5d34a", "green"),
  c("Maroon", "#5a1a22", "red"),
  c("Wine", "#5b1f33", "red"),
  c("Cherry", "#9e1b32", "red"),
  c("Rust", "#a4502b", "orange"),
  c("Terracotta", "#b4603f", "orange"),
  c("Orange", "#e07b2e", "orange"),
  c("Coral", "#e9806e", "orange"),
  c("Peach", "#f1b99a", "orange"),
  c("Mustard", "#c9a227", "yellow"),
  c("Butter", "#ecdca0", "yellow"),
  c("Lemon", "#f2e27a", "yellow"),
  c("Gold", "#c9a54a", "yellow"),
  c("Blush", "#e3c3bd", "pink"),
  c("Rose", "#d48a9a", "pink"),
  c("Dusty Rose", "#c49a9a", "pink"),
  c("Hot Pink", "#de3d84", "pink"),
  c("Fuchsia", "#c2287f", "pink"),
  c("Lilac", "#c6b1d8", "purple"),
  c("Lavender", "#b8a8d9", "purple"),
  c("Mauve", "#a3809a", "purple"),
  c("Plum", "#5b3a55", "purple"),
  c("Purple", "#6a3f8f", "purple"),
  c("Aubergine", "#3f2438", "purple"),
  c("Stripe", "#43506b", "multi"),
  c("Multi", "#9a8f7f", "multi"),
  c("Floral", "#c98f8f", "multi"),
  c("Leopard", "#b8874a", "multi"),
];

/** Swatch given to a colour whose name we don't recognise. */
export const UNKNOWN_SWATCH = "#8a8580";

const SPELLINGS: Readonly<Record<string, string>> = {
  gray: "grey",
  offwhite: "off white",
  "off-white": "off white",
  "light gray": "light grey",
  "dark gray": "dark grey",
  "heather gray": "heather grey",
  fuschia: "fuchsia",
  burgandy: "burgundy",
  beig: "beige",
  "navy blue": "navy",
  "jet black": "black",
  "pure white": "white",
  "optic white": "white",
  "olive green": "olive",
  "army green": "khaki",
  "dark green": "forest",
  "dark blue": "navy",
  "dark brown": "chocolate",
  "light pink": "blush",
  "baby pink": "blush",
  "dark red": "burgundy",
  "camel brown": "camel",
};

const BY_NAME = new Map(NAMED_COLOURS.map((colour) => [colour.name.toLowerCase(), colour]));

/**
 * The swatch and family for a colour name: an exact match ("Dusty Rose"), a
 * common spelling ("Gray"), or else the last word we know ("Washed Navy" →
 * Navy). Undefined when nothing matches.
 */
export function colourFromName(name: string): NamedColour | undefined {
  const key = name
    .toLowerCase()
    .replace(/[^a-z\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!key) return undefined;
  const exact = BY_NAME.get(SPELLINGS[key] ?? key);
  if (exact) return exact;
  const words = key.split(/[\s-]+/);
  for (let i = words.length - 1; i >= 0; i--) {
    const word = words[i] ?? "";
    const match = BY_NAME.get(SPELLINGS[word] ?? word);
    if (match) return match;
  }
  return undefined;
}
