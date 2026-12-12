import { describe, expect, it } from "vitest";
import { productStructuredData, type ProductStructuredDataInput } from "./product-structured-data";

const base: ProductStructuredDataInput = {
  url: "https://www.texora.io/product/linen-shirt",
  name: "Linen Shirt",
  description: "A relaxed linen shirt.",
  sku: "LS-1",
  images: ["https://www.texora.io/media/m/a/b/c.webp"],
  price: 149_900,
  currency: "EGP",
  inStock: true,
  finalSale: false,
  delivery: {
    freeFrom: 250_000,
    rates: { greater_cairo: { standard: 6_000 }, rest_of_egypt: { standard: 9_500 } },
  },
  seller: "Texora",
};

describe("productStructuredData", () => {
  it("is one Offer with price, stock, condition and the seller", () => {
    const offer = productStructuredData(base).offers;
    expect(offer).toMatchObject({
      "@type": "Offer",
      price: "1499.00",
      priceCurrency: "EGP",
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { name: "Texora" },
    });
  });

  it("charges each zone's delivery below the free threshold, nothing above it", () => {
    const rates = (price: number) =>
      productStructuredData({ ...base, price }).offers.shippingDetails?.map(
        (s) => s.shippingRate.value,
      );
    expect(rates(149_900)).toEqual(["60.00", "95.00"]);
    expect(rates(300_000)).toEqual(["0.00", "0.00"]);
  });

  it("states 15-day free returns, or none for final sale", () => {
    expect(productStructuredData(base).offers.hasMerchantReturnPolicy).toMatchObject({
      merchantReturnDays: 15,
      returnFees: "https://schema.org/FreeReturn",
    });
    expect(
      productStructuredData({ ...base, finalSale: true }).offers.hasMerchantReturnPolicy
        .returnPolicyCategory,
    ).toBe("https://schema.org/MerchantReturnNotPermitted");
  });

  it("adds ratings only when there are reviews, and leaves delivery out when unknown", () => {
    expect(productStructuredData(base)).not.toHaveProperty("aggregateRating");
    expect(
      productStructuredData({ ...base, rating: { average: 4.5, count: 6 } }).aggregateRating,
    ).toMatchObject({ ratingValue: 4.5, reviewCount: 6 });
    expect(productStructuredData({ ...base, delivery: null }).offers).not.toHaveProperty(
      "shippingDetails",
    );
  });
});
