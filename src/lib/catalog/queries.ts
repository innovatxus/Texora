import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  getLiveCategoryByPath,
  getLiveCollectionBySlug,
  listLiveCategories,
  listStores,
} from "@/lib/data/catalog-structure";
import { listAllLiveProducts, listVariantStockRows } from "@/lib/data/products";
import type { Category, Collection, Department, Store } from "@/lib/validation";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { buildListingProducts } from "./build-index";
import { localizeListing } from "./localize";
import type { ListingProduct } from "./listing-types";
import { contentTranslator } from "@/lib/site-translations/catalogue";
import { translateFields } from "@/lib/site-translations/fields";

/**
 * Cached catalog reads for pages. Tags match what back-office saves will
 * revalidate: "products", "inventory", "categories", "collections", "stores".
 */

/** Compact data for every live product in a language, cached and used by all listings. */
export async function getListingIndex(locale: Locale = DEFAULT_LOCALE): Promise<ListingProduct[]> {
  "use cache";
  cacheTag("products", "inventory");
  cacheLife("hours");
  const [products, stock] = await Promise.all([listAllLiveProducts(), listVariantStockRows()]);
  return buildListingProducts(products, stock).map((p) => localizeListing(p, locale));
}

/** Names, descriptions and search text in a language (the AI's translations of the team's text). */
async function inLanguage<T>(value: T, locale: Locale): Promise<T> {
  if (locale === DEFAULT_LOCALE || value === null) return value;
  return translateFields(value, await contentTranslator(locale));
}

/** Live categories in a department, cached. */
export async function getDepartmentCategories(
  department: Department,
  locale: Locale = DEFAULT_LOCALE,
): Promise<Category[]> {
  "use cache";
  cacheTag("categories", "translations");
  cacheLife("hours");
  return inLanguage(await listLiveCategories(department), locale);
}

/** A live category by its path, cached. */
export async function getCategory(
  path: readonly string[],
  locale: Locale = DEFAULT_LOCALE,
): Promise<Category | null> {
  "use cache";
  cacheTag("categories", "translations");
  cacheLife("hours");
  return inLanguage(await getLiveCategoryByPath(path), locale);
}

/** A live collection by slug, cached. */
export async function getCollection(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): Promise<Collection | null> {
  "use cache";
  cacheTag("collections", `collection:${slug}`, "translations");
  cacheLife("hours");
  return inLanguage(await getLiveCollectionBySlug(slug), locale);
}

/** Every store, cached. */
export async function getStores(): Promise<Store[]> {
  "use cache";
  cacheTag("stores");
  cacheLife("days");
  return listStores();
}

/** Listing data for the given product IDs, in the same order, skipping missing ones. */
export async function getProductsForIds(
  ids: readonly string[],
  locale: Locale = DEFAULT_LOCALE,
): Promise<ListingProduct[]> {
  const index = await getListingIndex(locale);
  const byId = new Map(index.map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is ListingProduct => p !== undefined);
}
