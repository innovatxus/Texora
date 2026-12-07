import { localeFromAcceptLanguage, localizePath, splitLocale } from "./config";
import { createTranslator } from "./translate";

describe("language URLs", () => {
  it("prefixes Arabic paths and leaves English, external and English-only paths alone", () => {
    expect(localizePath("/men", "ar")).toBe("/ar/men");
    expect(localizePath("/", "ar")).toBe("/ar");
    expect(localizePath("/search?q=dress#top", "ar")).toBe("/ar/search?q=dress#top");
    expect(localizePath("/ar/men", "ar")).toBe("/ar/men");
    expect(localizePath("/ar/men", "en")).toBe("/men");
    expect(localizePath("/merchant/products", "ar")).toBe("/ar/merchant/products");
    expect(localizePath("/admin/orders", "ar")).toBe("/ar/admin/orders");
    expect(localizePath("/styleguide", "ar")).toBe("/styleguide");
    expect(localizePath("https://example.com", "ar")).toBe("https://example.com");
    expect(localizePath("#reviews", "ar")).toBe("#reviews");
    expect(localizePath("//evil.com", "ar")).toBe("//evil.com");
  });

  it("splits the language from a path", () => {
    expect(splitLocale("/ar/men/shirts")).toEqual({
      locale: "ar",
      path: "/men/shirts",
      prefixed: true,
    });
    expect(splitLocale("/ar")).toEqual({ locale: "ar", path: "/", prefixed: true });
    expect(splitLocale("/arabic-dress")).toEqual({
      locale: "en",
      path: "/arabic-dress",
      prefixed: false,
    });
  });

  it("reads the browser's preferred language", () => {
    expect(localeFromAcceptLanguage("ar-EG,ar;q=0.9,en;q=0.8")).toBe("ar");
    expect(localeFromAcceptLanguage("en-US,en;q=0.9,ar;q=0.5")).toBe("en");
    expect(localeFromAcceptLanguage("fr-FR,ar;q=0.4")).toBe("ar");
    expect(localeFromAcceptLanguage("fr-FR")).toBeNull();
    expect(localeFromAcceptLanguage(null)).toBeNull();
  });
});

describe("translator", () => {
  const catalogue = {
    "Add to bag": "أضف للشنطة",
    "Hello {name}": "أهلاً {name}",
    "{count} items": {
      zero: "مفيش منتجات",
      one: "منتج واحد",
      two: "منتجين",
      few: "{count} منتجات",
      many: "{count} منتج",
      other: "{count} منتج",
    },
  };
  it("translates, fills values and falls back to English", () => {
    const t = createTranslator("ar", catalogue);
    expect(t("Add to bag")).toBe("أضف للشنطة");
    expect(t("Hello {name}", { name: "Mona" })).toBe("أهلاً Mona");
    expect(t("Not translated yet")).toBe("Not translated yet");
    expect(createTranslator("en", catalogue)("Add to bag")).toBe("Add to bag");
  });
  it("uses Arabic plural forms", () => {
    const t = createTranslator("ar", catalogue);
    const n = (count: number) => t.plural(count, "{count} item", "{count} items");
    expect([0, 1, 2, 3, 11, 100].map(n)).toEqual([
      "مفيش منتجات",
      "منتج واحد",
      "منتجين",
      "3 منتجات",
      "11 منتج",
      "100 منتج",
    ]);
    expect(createTranslator("en", catalogue).plural(1, "{count} item", "{count} items")).toBe(
      "1 item",
    );
  });
});
