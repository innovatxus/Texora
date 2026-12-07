/**
 * Products in the shopper's language. Arabic pages show a product's Arabic
 * name, description and colours when it has them (merchant products get
 * them from the AI on submit), and English otherwise. Colour names without a
 * product translation use the site's own colour names (أسود، كحلي…).
 */
import { catalogueFor } from "@/i18n/catalogue";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { createTranslator } from "@/i18n/translate";
import type { Product } from "@/lib/validation/catalog";
import type { ListingProduct } from "./listing-types";

/** A colour's name: the product's translation, else the site's colour name, else as written. */
function colourName(locale: Locale, own: string | undefined, english: string): string {
  return own?.trim() || createTranslator(locale, catalogueFor(locale))(english);
}

export function localizeListing(product: ListingProduct, locale: Locale): ListingProduct {
  if (locale === DEFAULT_LOCALE) return product;
  const ar = product.ar;
  return {
    ...product,
    name: ar?.name || product.name,
    colors: product.colors.map((c) => ({
      ...c,
      name: colourName(locale, ar?.colors[c.code], c.name),
    })),
  };
}

export function localizeProduct(product: Product, locale: Locale): Product {
  if (locale === DEFAULT_LOCALE) return product;
  const ar = product.i18n?.ar;
  return {
    ...product,
    name: ar?.name || product.name,
    description: ar?.description || product.description,
    details: {
      ...product.details,
      ...(ar?.fitNotes ? { fitNotes: ar.fitNotes } : {}),
      ...(ar?.modelInfo ? { modelInfo: ar.modelInfo } : {}),
    },
    colors: product.colors.map((c) => ({
      ...c,
      name: colourName(locale, ar?.colors[c.code], c.name),
    })),
    seo: ar?.seo?.title ? { ...product.seo, ...ar.seo } : product.seo,
  };
}
