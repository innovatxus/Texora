// The real store's structure: category tree, default settings and the
// collections the menu links to. Used by the live-project setup
// (scripts/bootstrap.ts) and by the test fixtures, so both describe the same store.
import {
  categorySchema,
  collectionSchema,
  storeSettingsSchema,
  type Category,
  type Collection,
  type Product,
  type StoreSettings,
} from "../../src/lib/validation";
import { CATEGORIES } from "./catalog-definitions";
import { categoryTitle, DEPARTMENT_LABELS } from "../../src/config/departments";
import { DEPARTMENTS } from "../../src/lib/validation/common";
import { CURRENCY } from "../../src/config/locale";

const cents = (dollars: number) => Math.round(dollars * 100);

/** Search and page titles for each department. */
const DEPARTMENT_SEO_TITLES = {
  women: "Women's clothing",
  men: "Men's clothing",
  cosmetics: "Cosmetics, skincare and fragrance",
} as const;

/** The category tree: the departments and their leaf categories. Shared with the live-project setup. */
export function buildCategories(): Category[] {
  const categories: Category[] = [];
  DEPARTMENTS.forEach((department, i) => {
    categories.push(
      categorySchema.parse({
        id: department,
        slug: department,
        name: DEPARTMENT_LABELS[department],
        department,
        parentId: null,
        path: [department],
        sortOrder: i,
        sizeType: department === "cosmetics" ? "one_size" : "alpha",
        facets: department === "cosmetics" ? ["type"] : ["material"],
        merchRules: { pinned: [], boosted: [], buried: [], defaultSort: "featured" },
        status: "live",
        seo: { title: DEPARTMENT_SEO_TITLES[department] },
      }),
    );
  });

  CATEGORIES.forEach((def, i) => {
    categories.push(
      categorySchema.parse({
        id: `${def.department}-${def.slug}`,
        slug: def.slug,
        name: def.name,
        department: def.department,
        parentId: def.department,
        path: [def.department, def.slug],
        sortOrder: i,
        sizeType: def.sizeType,
        facets: [...Object.keys(def.attributes), ...(def.materials.length ? ["material"] : [])],
        merchRules: { pinned: [], boosted: [], buried: [], defaultSort: "featured" },
        status: "live",
        seo: { title: categoryTitle(def.department, def.name) },
      }),
    );
  });
  return categories;
}

/** Default store settings. Shared with the live-project setup. */
export function buildStoreSettings(now: Date): StoreSettings {
  const settings = storeSettingsSchema.parse({
    currency: CURRENCY,
    freeShippingThreshold: cents(2_500),
    shippingRates: {
      greater_cairo: { standard: cents(60), express: cents(120) },
      rest_of_egypt: { standard: cents(95), express: cents(180) },
    },
    refundLimits: { customer_service: cents(10_000) },
    reservationMinutes: 15,
    loyalty: {
      pointsPerCurrencyUnit: 1,
      tierThresholds: { enthusiast: cents(25_000), icon: cents(75_000) },
      birthdayRewardPoints: 500,
    },
    features: {
      vendorMarketplace: true,
      quickView: false,
      cashOnDelivery: true,
      expressPay: false,
    },
    updatedAt: now,
  });
  return settings;
}

/**
 * The storefront's collections (linked from the menu and promotions). The
 * seed fills them from the catalog; the live-store setup creates them empty.
 */
export function buildCollections(live: readonly Product[]): Collection[] {
  return [
    {
      id: "the-linen-edit",
      slug: "the-linen-edit",
      name: "The Linen Edit",
      description: "Breathable, easy pieces in washed linen for warm days and long evenings.",
      productIds: live.filter((p) => p.attributes.material === "linen").map((p) => p.id),
    },
    {
      id: "new-arrivals",
      slug: "new-arrivals",
      name: "New Arrivals",
      description: "The latest additions to the collection.",
      productIds: [...live]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 24)
        .map((p) => p.id),
    },
    {
      id: "knitwear",
      slug: "knitwear",
      name: "Considered Knitwear",
      description: "Merino, cashmere and lambswool sweaters made to be worn for years.",
      productIds: live.filter((p) => p.categoryPath[1] === "sweaters").map((p) => p.id),
    },
  ].map((c) => collectionSchema.parse({ ...c, status: "live", seo: { title: c.name } }));
}
