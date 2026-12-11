/**
 * What each category asks merchants for in the product editor: the size type,
 * which fits are allowed, whether custom sizes are allowed, and its attribute
 * fields. Attribute keys and values match the storefront filters exactly
 * (`ATTRIBUTE_LABELS` in lib/catalog/listing), so merchant products filter
 * the same way as Texora's own.
 */
import type { FitFamily, SizeType } from "@/lib/validation/common";

export interface AttributeDefinition {
  key: string;
  label: string;
  /** "single": one value; "multi": several. */
  kind: "single" | "multi";
  options: readonly string[];
  required: boolean;
}

export interface CategoryProductConfig {
  categoryKey: string;
  label: string;
  sizeType: SizeType;
  fitFamilies: readonly FitFamily[];
  allowCustomSize: boolean;
  attributes: readonly AttributeDefinition[];
  /**
   * Cosmetics: no fabric composition, fits or size guide; sizes are what the
   * merchant writes ("50 ml", "Shade 02") and the care lines say how to use it.
   */
  beauty?: true;
}

/** Fibres for the composition rows (material + %, summing to 100). */
export const MATERIALS = [
  "cotton",
  "organic cotton",
  "pima cotton",
  "cotton poplin",
  "linen",
  "silk",
  "wool",
  "merino",
  "cashmere",
  "alpaca",
  "viscose",
  "viscose crepe",
  "lyocell",
  "modal",
  "polyester",
  "recycled polyester",
  "nylon",
  "elastane",
  "denim",
  "leather",
  "suede",
  "canvas",
  "straw",
  "rubber",
  "gold",
  "silver",
  "stainless steel",
] as const;

const single = (key: string, label: string, options: readonly string[], required = false) =>
  ({ key, label, kind: "single", options, required }) as const;

/** Fields every category offers (optional). */
const COMMON: readonly AttributeDefinition[] = [
  single("pattern", "Pattern", ["solid", "stripe", "check", "floral", "print"]),
  single("season", "Season", ["all-season", "spring-summer", "autumn-winter"]),
  single("closure", "Closure", ["none", "button", "zip", "tie", "pull-on"]),
];

/** Every kind of sweatshirt, shared by the women's and men's Sweatshirts categories. */
export const SWEATSHIRT_TYPES = [
  "crewneck sweatshirt",
  "pullover hoodie",
  "zip-up hoodie",
  "half-zip sweatshirt",
  "quarter-zip sweatshirt",
  "full-zip sweatshirt",
  "mock neck sweatshirt",
  "v-neck sweatshirt",
  "collared sweatshirt",
  "raglan sweatshirt",
  "graphic sweatshirt",
  "fleece sweatshirt",
  "sherpa sweatshirt",
  "cropped sweatshirt",
  "cropped hoodie",
  "oversized sweatshirt",
  "oversized hoodie",
  "sleeveless hoodie",
  "short-sleeve sweatshirt",
  "sweatshirt dress",
  "tracksuit top",
  "varsity sweatshirt",
] as const;

const sweatshirts = (categoryKey: string, fitFamilies: readonly FitFamily[]) => ({
  categoryKey,
  label: "Sweatshirts & hoodies",
  sizeType: "alpha" as const,
  fitFamilies,
  allowCustomSize: false,
  attributes: [
    single("type", "Type", SWEATSHIRT_TYPES, true),
    single("cut", "Cut", ["regular", "relaxed", "oversized", "cropped", "slim"]),
    ...COMMON,
  ],
});

const WOMEN_FITS: readonly FitFamily[] = ["regular", "petite", "tall", "plus"];
const MEN_FITS: readonly FitFamily[] = ["regular", "tall", "plus"];

export const CATEGORY_PRODUCT_CONFIG: readonly CategoryProductConfig[] = [
  {
    categoryKey: "women/dresses",
    label: "Dresses",
    sizeType: "alpha",
    fitFamilies: WOMEN_FITS,
    allowCustomSize: false,
    attributes: [
      single("length", "Length", ["mini", "midi", "maxi"], true),
      single("sleeve", "Sleeve", ["sleeveless", "short", "long"], true),
      single("neckline", "Neckline", ["crew", "v-neck", "square", "halter", "collared"]),
      ...COMMON,
    ],
  },
  {
    categoryKey: "women/tops",
    label: "Tops & Shirts",
    sizeType: "alpha",
    fitFamilies: WOMEN_FITS,
    allowCustomSize: false,
    attributes: [
      single("sleeve", "Sleeve", ["sleeveless", "short", "long"], true),
      single("neckline", "Neckline", ["crew", "v-neck", "collared", "boat"], true),
      ...COMMON,
    ],
  },
  {
    categoryKey: "women/sweaters",
    label: "Sweaters",
    sizeType: "alpha",
    fitFamilies: WOMEN_FITS,
    allowCustomSize: false,
    attributes: [
      single("neckline", "Neckline", ["crew", "v-neck", "turtleneck", "cardigan"], true),
      ...COMMON,
    ],
  },
  sweatshirts("women/sweatshirts", WOMEN_FITS),
  {
    categoryKey: "women/pants",
    label: "Pants",
    sizeType: "numeric",
    fitFamilies: WOMEN_FITS,
    allowCustomSize: false,
    attributes: [
      single("rise", "Rise", ["high", "mid"], true),
      single("leg", "Leg shape", ["wide", "straight", "tapered"], true),
      ...COMMON,
    ],
  },
  {
    categoryKey: "women/jeans",
    label: "Jeans",
    sizeType: "numeric",
    fitFamilies: WOMEN_FITS,
    allowCustomSize: false,
    attributes: [
      single("rise", "Rise", ["high", "mid"], true),
      single("leg", "Leg shape", ["wide", "straight", "slim", "barrel"], true),
      ...COMMON,
    ],
  },
  {
    categoryKey: "women/outerwear",
    label: "Coats & Jackets",
    sizeType: "alpha",
    fitFamilies: WOMEN_FITS,
    allowCustomSize: false,
    attributes: [single("length", "Length", ["cropped", "hip", "knee", "long"], true), ...COMMON],
  },
  {
    categoryKey: "men/shirts",
    label: "Shirts",
    sizeType: "alpha",
    fitFamilies: MEN_FITS,
    allowCustomSize: false,
    attributes: [
      single("cut", "Cut", ["slim", "standard", "relaxed"], true),
      single("sleeve", "Sleeve", ["short", "long"], true),
      ...COMMON,
    ],
  },
  {
    categoryKey: "men/tees-polos",
    label: "Tees & Polos",
    sizeType: "alpha",
    fitFamilies: MEN_FITS,
    allowCustomSize: false,
    attributes: [
      single("style", "Style", ["tee", "polo", "henley"], true),
      single("sleeve", "Sleeve", ["short", "long"], true),
      ...COMMON,
    ],
  },
  {
    categoryKey: "men/sweaters",
    label: "Sweaters",
    sizeType: "alpha",
    fitFamilies: MEN_FITS,
    allowCustomSize: false,
    attributes: [
      single(
        "neckline",
        "Neckline",
        ["crew", "v-neck", "quarter-zip", "cardigan", "turtleneck"],
        true,
      ),
      ...COMMON,
    ],
  },
  sweatshirts("men/sweatshirts", MEN_FITS),
  {
    categoryKey: "men/pants",
    label: "Pants",
    sizeType: "waist_inseam",
    fitFamilies: MEN_FITS,
    allowCustomSize: false,
    attributes: [
      single("cut", "Cut", ["slim", "straight", "relaxed"], true),
      single("style", "Style", ["chino", "trouser", "drawstring"], true),
      ...COMMON,
    ],
  },
  {
    categoryKey: "men/jeans",
    label: "Jeans",
    sizeType: "waist_inseam",
    fitFamilies: MEN_FITS,
    allowCustomSize: false,
    attributes: [single("cut", "Cut", ["slim", "straight", "relaxed", "tapered"], true), ...COMMON],
  },
  {
    categoryKey: "men/outerwear",
    label: "Coats & Jackets",
    sizeType: "alpha",
    fitFamilies: MEN_FITS,
    allowCustomSize: false,
    attributes: [single("length", "Length", ["hip", "thigh", "knee"], true), ...COMMON],
  },
];

/** Accessories, shoes and other fashion: one fit, sizes from the size type. */
const accessory = (
  categoryKey: string,
  label: string,
  sizeType: SizeType,
  attributes: readonly AttributeDefinition[],
  fitFamilies: readonly FitFamily[] = ["regular"],
): CategoryProductConfig => ({
  categoryKey,
  label,
  sizeType,
  fitFamilies,
  allowCustomSize: sizeType === "one_size",
  attributes: [...attributes, ...COMMON],
});

const MORE_FASHION: readonly CategoryProductConfig[] = [
  accessory(
    "women/skirts",
    "Skirts",
    "alpha",
    [single("length", "Length", ["mini", "midi", "maxi"], true)],
    WOMEN_FITS,
  ),
  accessory(
    "women/modest-wear",
    "Modest wear & abayas",
    "alpha",
    [single("type", "Type", ["abaya", "kaftan", "maxi dress", "hijab"], true)],
    WOMEN_FITS,
  ),
  accessory(
    "women/activewear",
    "Activewear",
    "alpha",
    [single("type", "Type", ["leggings", "sports bra", "top", "jacket"], true)],
    WOMEN_FITS,
  ),
  accessory(
    "women/swimwear",
    "Swimwear",
    "alpha",
    [single("style", "Style", ["one-piece", "bikini", "burkini", "cover-up"], true)],
    WOMEN_FITS,
  ),
  accessory(
    "women/lingerie-loungewear",
    "Lingerie & loungewear",
    "alpha",
    [single("type", "Type", ["bra", "briefs", "pyjamas", "robe"], true)],
    WOMEN_FITS,
  ),
  accessory("women/shoes", "Shoes", "shoe", [
    single("style", "Style", ["sneakers", "flats", "heels", "sandals", "boots", "loafers"], true),
  ]),
  accessory("women/bags", "Bags", "one_size", [
    single("style", "Style", ["tote", "shoulder", "crossbody", "clutch", "backpack"], true),
  ]),
  accessory("women/accessories", "Accessories", "one_size", [
    single(
      "type",
      "Type",
      ["scarf", "belt", "hat", "sunglasses", "wallet", "hair accessory"],
      true,
    ),
  ]),
  accessory("women/jewellery-watches", "Jewellery & watches", "one_size", [
    single("type", "Type", ["necklace", "earrings", "bracelet", "ring", "watch"], true),
  ]),
  accessory(
    "men/suits-blazers",
    "Suits & blazers",
    "alpha",
    [single("type", "Type", ["suit", "blazer", "waistcoat"], true)],
    MEN_FITS,
  ),
  accessory(
    "men/activewear",
    "Activewear",
    "alpha",
    [single("type", "Type", ["shorts", "joggers", "top", "jacket"], true)],
    MEN_FITS,
  ),
  accessory(
    "men/underwear-loungewear",
    "Underwear & loungewear",
    "alpha",
    [single("type", "Type", ["boxers", "briefs", "pyjamas", "robe"], true)],
    MEN_FITS,
  ),
  accessory("men/shoes", "Shoes", "shoe", [
    single("style", "Style", ["sneakers", "loafers", "boots", "sandals", "formal"], true),
  ]),
  accessory("men/bags", "Bags", "one_size", [
    single("style", "Style", ["backpack", "messenger", "tote", "weekender"], true),
  ]),
  accessory("men/accessories", "Accessories", "one_size", [
    single("type", "Type", ["belt", "wallet", "hat", "scarf", "sunglasses", "tie"], true),
  ]),
  accessory("men/watches-jewellery", "Watches & jewellery", "one_size", [
    single("type", "Type", ["watch", "bracelet", "ring", "necklace", "cufflinks"], true),
  ]),
];

/** A cosmetics category: one fit, sizes written by the merchant. */
const beauty = (
  categoryKey: string,
  label: string,
  attributes: readonly AttributeDefinition[],
): CategoryProductConfig => ({
  categoryKey,
  label,
  sizeType: "one_size",
  fitFamilies: ["regular"],
  allowCustomSize: true,
  attributes,
  beauty: true,
});

const COSMETICS: readonly CategoryProductConfig[] = [
  beauty("cosmetics/makeup", "Makeup", [
    single(
      "type",
      "Type",
      [
        "foundation",
        "concealer",
        "powder",
        "primer",
        "blush",
        "bronzer",
        "highlighter",
        "eyeshadow",
        "eyeliner",
        "mascara",
        "brows",
        "lipstick",
        "lip gloss",
        "lip liner",
        "nail polish",
        "setting spray",
        "makeup set",
      ],
      true,
    ),
    single("finish", "Finish", ["matte", "satin", "natural", "dewy", "shimmer"]),
  ]),
  beauty("cosmetics/skincare", "Skincare", [
    single(
      "type",
      "Type",
      [
        "cleanser",
        "toner",
        "serum",
        "moisturiser",
        "sunscreen",
        "face mask",
        "eye cream",
        "exfoliator",
        "face oil",
        "lip care",
        "skincare set",
      ],
      true,
    ),
    single("skin", "Skin type", ["all skin types", "dry", "oily", "combination", "sensitive"]),
  ]),
  beauty("cosmetics/fragrance", "Fragrance", [
    single(
      "type",
      "Type",
      ["eau de parfum", "eau de toilette", "perfume oil", "body mist", "oud & bakhoor", "gift set"],
      true,
    ),
    single("scent", "Scent", ["floral", "woody", "oriental", "fresh", "citrus", "sweet", "musk"]),
  ]),
  beauty("cosmetics/haircare", "Hair care", [
    single(
      "type",
      "Type",
      ["shampoo", "conditioner", "hair mask", "hair oil", "styling", "hair colour", "hair set"],
      true,
    ),
    single("hair", "Hair type", ["all hair types", "dry", "oily", "curly", "colour-treated"]),
  ]),
  beauty("cosmetics/bath-body", "Bath & body", [
    single(
      "type",
      "Type",
      ["body wash", "soap", "body lotion", "body oil", "body scrub", "hand cream", "deodorant"],
      true,
    ),
  ]),
  beauty("cosmetics/tools", "Beauty tools", [
    single(
      "type",
      "Type",
      ["makeup brushes", "sponges", "hair tools", "nail tools", "mirrors", "makeup bags"],
      true,
    ),
  ]),
  beauty("cosmetics/grooming", "Men's grooming", [
    single(
      "type",
      "Type",
      ["beard care", "shaving", "aftershave", "face care", "hair styling", "grooming set"],
      true,
    ),
  ]),
];

const BY_KEY = new Map(
  [...CATEGORY_PRODUCT_CONFIG, ...MORE_FASHION, ...COSMETICS].map((c) => [c.categoryKey, c]),
);

/** Every category merchants can list in, clothing first. */
export const ALL_CATEGORY_CONFIGS: readonly CategoryProductConfig[] = [...BY_KEY.values()];

/** The editor config for a leaf category, or undefined for one merchants can't use. */
export function productConfigFor(categoryKey: string): CategoryProductConfig | undefined {
  return BY_KEY.get(categoryKey);
}

/** Problems with attribute values for a category: missing required fields or unknown values. */
export function attributeProblems(
  categoryKey: string,
  attributes: Readonly<Record<string, string | readonly string[]>>,
): Array<{ key: string; message: string }> {
  const config = productConfigFor(categoryKey);
  if (!config) return [{ key: "category", message: "Choose a specific category" }];
  const problems: Array<{ key: string; message: string }> = [];
  for (const def of config.attributes) {
    const raw = attributes[def.key];
    const values = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
    if (def.required && values.length === 0) {
      problems.push({ key: def.key, message: `Fill in the required attribute: ${def.label}` });
    }
    if (values.some((v) => !def.options.includes(v))) {
      problems.push({ key: def.key, message: `Choose ${def.label.toLowerCase()} from the list` });
    }
  }
  return problems;
}

/** True for categories that sell cosmetics rather than clothing or accessories. */
export function isBeautyCategory(categoryKey: string): boolean {
  return productConfigFor(categoryKey)?.beauty === true;
}

/**
 * Composition rows must name known materials, have whole percentages and add
 * up to 100. Cosmetics have none, so an empty list is fine for them.
 */
export function compositionProblem(
  rows: ReadonlyArray<{ material: string; percent: number }>,
  optional = false,
): string | null {
  if (rows.length === 0) return optional ? null : "Add the fabric composition";
  if (rows.some((r) => !(MATERIALS as readonly string[]).includes(r.material))) {
    return "Choose each material from the list";
  }
  if (new Set(rows.map((r) => r.material)).size !== rows.length) {
    return "List each material once";
  }
  if (rows.some((r) => !Number.isInteger(r.percent) || r.percent <= 0)) {
    return "Use whole percentages above 0";
  }
  const total = rows.reduce((sum, r) => sum + r.percent, 0);
  return total === 100 ? null : `Total ${total}% — composition must add up to 100%`;
}

/** "55% linen, 45% cotton" for the product's fabric line. */
export function formatComposition(
  rows: ReadonlyArray<{ material: string; percent: number }>,
): string {
  return [...rows]
    .sort((a, b) => b.percent - a.percent)
    .map((r) => `${r.percent}% ${r.material}`)
    .join(", ");
}
