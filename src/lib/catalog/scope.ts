import "server-only";
import { z } from "zod";
import { buildIndex, search } from "@/lib/search/match";
import { getSearchDocuments } from "@/lib/search/index-data";
import {
  ATTRIBUTE_LABELS,
  NEW_ARRIVALS_SLUG,
  newArrivals,
  type FacetContext,
  type SortKey,
} from "./listing";
import type { ListingProduct } from "./listing-types";
import {
  getCategory,
  getCollection,
  getDepartmentCategories,
  getListingIndex,
  getStores,
} from "./queries";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { ACCESSORY_CATEGORY_SLUGS, isAccessoryPath } from "@/config/departments";
import { DEPARTMENTS } from "@/lib/validation/common";

/** What a listing shows. Serialisable, so client filter drawers can ask for counts. */
export const listingScopeSchema = z.object({
  department: z.enum(DEPARTMENTS).optional(),
  /** A section across departments: Accessories gathers the women's and men's accessories. */
  section: z.enum(["accessories"]).optional(),
  /** Category key, e.g. "women/dresses". */
  categoryKey: z.string().max(80).optional(),
  collection: z.string().max(80).optional(),
  sale: z.boolean().optional(),
  query: z.string().max(80).optional(),
  /** A merchant shop's products (the shop page grid). */
  shopId: z.string().max(128).optional(),
});
export type ListingScope = z.infer<typeof listingScopeSchema>;

export interface ResolvedScope {
  products: ListingProduct[];
  /** Relevance order for search, pin order for collections and categories. */
  pinned: string[];
  /** Category merchandising: shown after pins / at the end of the featured sort. */
  boosted: string[];
  buried: string[];
  /** Sort used when the URL doesn't choose one (category setting, else featured). */
  defaultSort: SortKey;
  context: FacetContext;
}

/** The products and facets for a listing scope (department, category, collection, sale or search). */
export async function resolveScope(
  scope: ListingScope,
  locale: Locale = DEFAULT_LOCALE,
): Promise<ResolvedScope> {
  const [index, stores] = await Promise.all([getListingIndex(locale), getStores()]);
  let products = index;
  let pinned: string[] = [];

  if (scope.department) products = products.filter((p) => p.department === scope.department);
  if (scope.section === "accessories")
    products = products.filter((p) => isAccessoryPath(p.categoryPath));
  let defaultSort: SortKey = "featured";
  let boosted: string[] = [];
  let buried: string[] = [];
  if (scope.categoryKey) {
    const key = scope.categoryKey;
    const rules = (await getCategory(key.split("/")))?.merchRules;
    if (rules) {
      pinned = rules.pinned;
      boosted = rules.boosted;
      buried = rules.buried;
      defaultSort = rules.defaultSort;
    }
    products = products.filter((p) => {
      const own = p.categoryPath.join("/");
      return own === key || own.startsWith(`${key}/`);
    });
  }
  if (scope.shopId) products = products.filter((p) => p.shop?.id === scope.shopId);
  if (scope.sale)
    products = products.filter((p) => p.compareAtPrice !== undefined && p.compareAtPrice > p.price);
  if (scope.collection) {
    const collection = await getCollection(scope.collection, locale);
    if (scope.collection === NEW_ARRIVALS_SLUG) {
      const fresh = newArrivals(products, collection?.productIds ?? [], Date.now());
      products = fresh.products;
      pinned = fresh.order;
    } else {
      const ids = new Set(collection?.productIds ?? []);
      products = products.filter((p) => ids.has(p.id));
      pinned = collection?.productIds ?? [];
    }
  }
  if (scope.query) {
    const result = search(buildIndex(await getSearchDocuments()), scope.query, 500);
    const order = result.products.map((d) => d.id);
    const ids = new Set(order);
    products = products.filter((p) => ids.has(p.id));
    pinned = order;
  }

  // Category facet for scopes wider than one category.
  let categories: FacetContext["categories"];
  if (!scope.categoryKey || scope.categoryKey.split("/").length < 2) {
    const departments = scope.department
      ? [scope.department]
      : scope.section === "accessories"
        ? (["women", "men"] as const)
        : DEPARTMENTS;
    const lists = await Promise.all(departments.map((d) => getDepartmentCategories(d, locale)));
    const seen = new Map<string, string>();
    for (const c of lists.flat())
      if (
        c.parentId !== null &&
        !seen.has(c.slug) &&
        (scope.section !== "accessories" || ACCESSORY_CATEGORY_SLUGS.includes(c.slug))
      )
        seen.set(c.slug, c.name);
    categories = [...seen].map(([slug, name]) => ({ slug, name }));
  }

  const present = new Set(products.flatMap((p) => Object.keys(p.attributes)));
  const attributeKeys = Object.keys(ATTRIBUTE_LABELS).filter((k) => present.has(k));

  return {
    products,
    pinned,
    boosted,
    buried,
    defaultSort,
    context: {
      ...(categories ? { categories } : {}),
      attributeKeys,
      stores: stores.map((s) => ({ id: s.id, name: s.name })),
      ...(scope.sale ? { saleScope: true } : {}),
    },
  };
}
