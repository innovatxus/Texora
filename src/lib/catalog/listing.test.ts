import {
  newArrivals,
  applyFilters,
  computeFacets,
  countActiveFilters,
  describeActiveFilters,
  EMPTY_FILTERS,
  isFilterSelected,
  pageOf,
  parseListingQuery,
  sortProducts,
  toggleFilter,
  toSearchParams,
} from "./listing";
import type { ListingProduct } from "./listing-types";

const NOW = Date.parse("2026-10-19T00:00:00Z");
const DAY = 86_400_000;

function product(id: string, overrides: Partial<ListingProduct> = {}): ListingProduct {
  return {
    id,
    slug: id,
    name: id,
    department: "women",
    categoryPath: ["women", "dresses"],
    attributes: { material: ["linen"] },
    fitFamilies: ["regular"],
    defaultFit: "regular",
    sizeType: "alpha",
    colors: [
      {
        code: "navy",
        name: "Navy",
        family: "blue",
        swatch: "#000",
        image: { url: "", alt: "" },
        sizes: [],
      },
    ],
    price: 300_000,
    maxPrice: 9000,
    badges: [],
    ratingAvg: 4,
    ratingCount: 10,
    salesRank: 1,
    createdAt: NOW - 100 * DAY,
    updatedAt: NOW - 100 * DAY,
    sizesInStock: ["S", "M"],
    inStockOnline: true,
    storesInStock: [],
    ...overrides,
  };
}

const catalog = [
  product("a", {
    price: 4000,
    salesRank: 3,
    sizesInStock: ["S"],
    fitFamilies: ["regular", "petite"],
  }),
  product("b", {
    price: 450_000,
    compareAtPrice: 600_000,
    salesRank: 1,
    attributes: { material: ["silk"] },
    colors: [
      {
        code: "black",
        name: "Black",
        family: "black",
        swatch: "#000",
        image: { url: "", alt: "" },
        sizes: [],
      },
    ],
    createdAt: NOW - 5 * DAY,
  }),
  product("c", {
    price: 1_200_000,
    salesRank: 2,
    categoryPath: ["women", "outerwear"],
    storesInStock: ["soho"],
    sizesInStock: ["L"],
  }),
  product("d", { price: 300_000, salesRank: 4, inStockOnline: false, sizesInStock: [] }),
];

const context = {
  categories: [
    { slug: "dresses", name: "Dresses" },
    { slug: "outerwear", name: "Coats & jackets" },
  ],
  attributeKeys: ["material"],
  stores: [{ id: "soho", name: "Texora SoHo" }],
};

const ids = (ps: ListingProduct[]) => ps.map((p) => p.id).sort();

describe("parseListingQuery", () => {
  it("reads repeated and comma-separated values, sort and page", () => {
    const q = parseListingQuery({
      size: ["S", "M,L"],
      color: "blue",
      sort: "price_asc",
      page: "3",
      material: "linen",
    });
    expect(q.filters.size).toEqual(["S", "M", "L"]);
    expect(q.filters.color).toEqual(["blue"]);
    expect(q.filters.attrs).toEqual({ material: ["linen"] });
    expect(q.sort).toBe("price_asc");
    expect(q.page).toBe(3);
  });

  it("ignores malformed values instead of throwing", () => {
    const q = parseListingQuery({ sort: "cheapest", page: "-4", price: "1-2", sale: "yes" });
    expect(q.sort).toBe("featured");
    expect(q.page).toBe(1);
    expect(q.filters.price).toEqual([]);
    expect(q.filters.sale).toBe(false);
  });

  it("round-trips through the URL", () => {
    const q = parseListingQuery({
      size: ["M", "S"],
      material: "silk",
      sale: "1",
      sort: "newest",
      page: "2",
    });
    const again = parseListingQuery(
      Object.fromEntries(
        [...toSearchParams(q).entries()].reduce(
          (m, [k, v]) => m.set(k, [...(m.get(k) ?? []), v]),
          new Map<string, string[]>(),
        ),
      ),
    );
    expect(again).toEqual(q);
  });
});

describe("applyFilters", () => {
  it("ORs values within a group", () => {
    expect(ids(applyFilters(catalog, { ...EMPTY_FILTERS, size: ["S", "L"] }, NOW))).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("ANDs across groups", () => {
    expect(
      ids(
        applyFilters(catalog, { ...EMPTY_FILTERS, size: ["S", "L"], category: ["dresses"] }, NOW),
      ),
    ).toEqual(["a", "b"]);
  });

  it("filters price ranges, sale, new, availability and attributes", () => {
    expect(
      ids(applyFilters(catalog, { ...EMPTY_FILTERS, price: ["0-1000", "10000-"] }, NOW)),
    ).toEqual(["a", "c"]);
    expect(ids(applyFilters(catalog, { ...EMPTY_FILTERS, sale: true }, NOW))).toEqual(["b"]);
    expect(ids(applyFilters(catalog, { ...EMPTY_FILTERS, new: true }, NOW))).toEqual(["b"]);
    expect(ids(applyFilters(catalog, { ...EMPTY_FILTERS, availability: ["soho"] }, NOW))).toEqual([
      "c",
    ]);
    expect(
      ids(applyFilters(catalog, { ...EMPTY_FILTERS, attrs: { material: ["silk"] } }, NOW)),
    ).toEqual(["b"]);
    expect(ids(applyFilters(catalog, { ...EMPTY_FILTERS, fit: ["petite"] }, NOW))).toEqual(["a"]);
  });
});

describe("computeFacets", () => {
  const facet = (facets: ReturnType<typeof computeFacets>, key: string) =>
    facets.find((f) => f.key === key);

  it("counts each facet with the other filters applied, not its own", () => {
    const facets = computeFacets(
      catalog,
      { ...EMPTY_FILTERS, size: ["S"], category: ["dresses"] },
      context,
      NOW,
    );
    // Size counts ignore the size filter but respect category.
    expect(facet(facets, "size")?.options.map((o) => [o.value, o.count, o.selected])).toEqual([
      ["S", 2, true],
      ["M", 1, false],
    ]);
    // Category counts ignore category but respect size.
    expect(facet(facets, "category")?.options.map((o) => [o.value, o.count])).toEqual([
      ["dresses", 2],
    ]);
  });

  it("orders sizes by the size run", () => {
    const facets = computeFacets(catalog, EMPTY_FILTERS, context, NOW);
    expect(facet(facets, "size")?.options.map((o) => o.value)).toEqual(["S", "M", "L"]);
  });

  it("offers colour swatches, stores and highlights", () => {
    const facets = computeFacets(catalog, EMPTY_FILTERS, context, NOW);
    expect(facet(facets, "color")?.options.map((o) => o.value)).toEqual(["black", "blue"]);
    expect(facet(facets, "availability")?.options).toEqual([
      { value: "online", label: "In stock online", count: 3, selected: false },
      { value: "soho", label: "In store: SoHo", count: 1, selected: false },
    ]);
    expect(facet(facets, "toggles")?.options.map((o) => [o.value, o.count])).toEqual([
      ["sale", 1],
      ["new", 1],
    ]);
  });

  it("drops the sale toggle on sale-only scopes", () => {
    const facets = computeFacets(catalog, EMPTY_FILTERS, { ...context, saleScope: true }, NOW);
    expect(facet(facets, "toggles")?.options.map((o) => o.value)).toEqual(["new"]);
  });
});

describe("sorting and paging", () => {
  it("sorts by each key with a stable tiebreak", () => {
    expect(sortProducts(catalog, "price_asc").map((p) => p.id)).toEqual(["a", "d", "b", "c"]);
    expect(sortProducts(catalog, "featured").map((p) => p.id)).toEqual(["b", "c", "a", "d"]);
    expect(sortProducts(catalog, "newest")[0]?.id).toBe("b");
  });

  it("puts pinned products first in the featured sort only", () => {
    expect(sortProducts(catalog, "featured", ["d", "a"]).map((p) => p.id)).toEqual([
      "d",
      "a",
      "b",
      "c",
    ]);
    expect(sortProducts(catalog, "price_desc", ["d"])[0]?.id).toBe("c");
  });

  it("boosts and buries in the featured sort, after pins", () => {
    // Featured order without rules is b, c, a, d.
    expect(
      sortProducts(catalog, "featured", ["c"], { boosted: ["d"], buried: ["b"] }).map((p) => p.id),
    ).toEqual(["c", "d", "a", "b"]);
    expect(sortProducts(catalog, "price_asc", [], { buried: ["a"] })[0]?.id).toBe("a");
  });

  it("uses and omits the listing's own default sort", () => {
    expect(parseListingQuery({}, [], "newest").sort).toBe("newest");
    expect(parseListingQuery({ sort: "price_asc" }, [], "newest").sort).toBe("price_asc");
    expect(
      toSearchParams({ filters: EMPTY_FILTERS, sort: "newest", defaultSort: "newest" }).has("sort"),
    ).toBe(false);
    expect(
      toSearchParams({ filters: EMPTY_FILTERS, sort: "featured", defaultSort: "newest" }).get(
        "sort",
      ),
    ).toBe("featured");
  });

  it("pages cumulatively for load more", () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    expect(pageOf(items, 1)).toMatchObject({ shown: 24, total: 50, hasMore: true });
    expect(pageOf(items, 3)).toMatchObject({ shown: 50, hasMore: false });
  });
});

describe("filter helpers", () => {
  it("toggles values and booleans", () => {
    let f = toggleFilter(EMPTY_FILTERS, "size", "M");
    f = toggleFilter(f, "material", "linen");
    f = toggleFilter(f, "sale", "1");
    expect(f).toMatchObject({ size: ["M"], attrs: { material: ["linen"] }, sale: true });
    expect(countActiveFilters(f)).toBe(3);
    f = toggleFilter(f, "material", "linen");
    expect(f.attrs).toEqual({});
  });

  it("describes active filters as readable chips", () => {
    const filters = { ...EMPTY_FILTERS, color: ["blue"], attrs: { material: ["silk"] }, new: true };
    const chips = describeActiveFilters(filters, computeFacets(catalog, filters, context, NOW));
    expect(chips.map((c) => c.label)).toEqual(["Blue", "Material: Silk", "New arrivals"]);
  });

  it("reports whether an option is selected", () => {
    const f = { ...EMPTY_FILTERS, size: ["M"], attrs: { material: ["silk"] }, sale: true };
    expect(isFilterSelected(f, "size", "M")).toBe(true);
    expect(isFilterSelected(f, "size", "L")).toBe(false);
    expect(isFilterSelected(f, "material", "silk")).toBe(true);
    expect(isFilterSelected(f, "toggles", "sale")).toBe(true);
    expect(isFilterSelected(f, "toggles", "new")).toBe(false);
  });
});

describe("newArrivals", () => {
  const day = 86_400_000;
  const now = 1_000 * day;
  const item = (id: string, daysAgo: number) => ({ id, createdAt: now - daysAgo * day });

  it("puts hand-picked products first, then the newest from the last 60 days", () => {
    const recent = Array.from({ length: 30 }, (_, i) => item(`r${i}`, i + 1));
    const all = [...recent, item("old", 200), item("pick", 300)];
    const { order, products } = newArrivals(all, ["pick", "gone"], now);
    expect(order[0]).toBe("pick");
    expect(order.slice(1, 4)).toEqual(["r0", "r1", "r2"]);
    expect(order).not.toContain("old");
    expect(order).not.toContain("gone");
    expect(products).toHaveLength(31);
  });

  it("shows the newest products in a quiet spell, so the page is never empty", () => {
    const { order } = newArrivals([item("a", 400), item("b", 100), item("c", 250)], [], now);
    expect(order).toEqual(["b", "c", "a"]);
  });
});
