/**
 * schema.org Product data for product pages, following Google's merchant
 * listing guidance: one Offer with price, stock, condition, delivery to
 * Egypt (per zone, free above the threshold) and the return policy. The
 * seller is Texora; merchant shops stay private (D-085). Pure, so it is
 * unit tested.
 */
import { DELIVERY_DAYS } from "@/config/locale";
import { RETURN_WINDOW_DAYS } from "@/lib/returns/policy";

export interface ProductStructuredDataInput {
  /** Absolute product page URL. */
  url: string;
  name: string;
  description: string;
  sku: string;
  /** Absolute image URLs, the first photo of each colour. */
  images: readonly string[];
  /** Lowest price, in cents. */
  price: number;
  currency: string;
  inStock: boolean;
  finalSale: boolean;
  category?: string;
  rating?: { average: number; count: number };
  /** Delivery prices in cents; null when store settings can't be read. */
  delivery: {
    freeFrom: number;
    rates: Record<"greater_cairo" | "rest_of_egypt", { standard: number }>;
  } | null;
  seller: string;
}

const money = (cents: number) => (cents / 100).toFixed(2);

/** Delivery to one zone: its standard price (free above the threshold) and business days. */
function shipping(
  input: ProductStructuredDataInput,
  zone: "greater_cairo" | "rest_of_egypt",
  delivery: NonNullable<ProductStructuredDataInput["delivery"]>,
) {
  const rate = input.price >= delivery.freeFrom ? 0 : delivery.rates[zone].standard;
  const days = DELIVERY_DAYS[zone].standard;
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: money(rate), currency: input.currency },
    shippingDestination: {
      "@type": "DefinedRegion",
      addressCountry: "EG",
      // Greater Cairo by governorate (ISO 3166-2:EG); the rest of Egypt is the country.
      ...(zone === "greater_cairo" ? { addressRegion: ["C", "GZ"] } : {}),
    },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 2, unitCode: "DAY" },
      transitTime: {
        "@type": "QuantitativeValue",
        minValue: days.minDays,
        maxValue: days.maxDays,
        unitCode: "DAY",
      },
    },
  };
}

/** The JSON-LD object for a product page. */
export function productStructuredData(input: ProductStructuredDataInput) {
  const returns = input.finalSale
    ? {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "EG",
        returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
      }
    : {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "EG",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: RETURN_WINDOW_DAYS,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
      };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    sku: input.sku,
    ...(input.category ? { category: input.category } : {}),
    image: [...input.images],
    url: input.url,
    offers: {
      "@type": "Offer",
      url: input.url,
      price: money(input.price),
      priceCurrency: input.currency,
      availability: input.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: input.seller },
      ...(input.delivery
        ? {
            shippingDetails: [
              shipping(input, "greater_cairo", input.delivery),
              shipping(input, "rest_of_egypt", input.delivery),
            ],
          }
        : {}),
      hasMerchantReturnPolicy: returns,
    },
    ...(input.rating && input.rating.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: input.rating.average,
            reviewCount: input.rating.count,
          },
        }
      : {}),
  };
}
