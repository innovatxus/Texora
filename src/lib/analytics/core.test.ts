import {
  HOUSE,
  MARKET_MIN_SHOPS,
  dayKey,
  marketAnalytics,
  marketplaceAnalytics,
  parsePeriod,
  priceBand,
  shopAnalytics,
  type AnalyticsOrder,
  type AnalyticsReturn,
} from "./core";

const NOW = new Date("2026-12-10T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);

let seq = 0;
function order(
  lines: Array<{
    vendor?: string;
    product?: string;
    qty?: number;
    total?: number;
    size?: string;
    color?: string;
    sku?: string;
  }>,
  patch: Partial<AnalyticsOrder> = {},
): AnalyticsOrder {
  seq += 1;
  return {
    id: `o${seq}`,
    status: "delivered",
    placedAt: daysAgo(2),
    shippingAddress: { region: "C" } as AnalyticsOrder["shippingAddress"],
    lines: lines.map((l, i) => ({
      sku: l.sku ?? `sku-${seq}-${i}`,
      productId: l.product ?? "p1",
      name: `Product ${l.product ?? "p1"}`,
      colorName: l.color ?? "Black",
      size: l.size ?? "M",
      fitFamily: "regular",
      imageUrl: "",
      unitPrice: l.total ?? 100_000,
      quantity: l.qty ?? 1,
      discount: 0,
      lineTotal: l.total ?? 100_000,
      finalSale: false,
      ...(l.vendor === undefined ? {} : { vendorId: l.vendor }),
    })) as AnalyticsOrder["lines"],
    ...patch,
  };
}

describe("a shop's own sales", () => {
  it("counts only its own lines, never another seller's in the same order", () => {
    const orders = [
      order([
        { vendor: "a", total: 200_000 },
        { vendor: "b", total: 900_000 },
      ]),
      order([{ vendor: "b", total: 500_000 }]),
    ];
    const a = shopAnalytics({
      orders,
      returns: [],
      vendorId: "a",
      now: NOW,
      days: 30,
      commissionPercent: 5,
    });
    expect(a.totals).toMatchObject({ gross: 200_000, net: 200_000, orders: 1, units: 1 });
    expect(a.commission).toBe(10_000);
    expect(a.payout).toBe(190_000);
    expect(a.products.map((p) => p.key)).toEqual(["p1"]);
  });

  it("leaves out unpaid card orders, cancellations and anything outside the period", () => {
    const orders = [
      order([{ vendor: "a" }], { status: "pending_payment" }),
      order([{ vendor: "a" }], { status: "cancelled" }),
      order([{ vendor: "a" }], { placedAt: daysAgo(45) }),
      order([{ vendor: "a" }]),
    ];
    const a = shopAnalytics({
      orders,
      returns: [],
      vendorId: "a",
      now: NOW,
      days: 30,
      commissionPercent: 5,
    });
    expect(a.totals.orders).toBe(1);
    // The 45-day-old order is the previous period's.
    expect(a.previous.orders).toBe(1);
  });

  it("takes returned items off net sales, with their reasons", () => {
    const o = order([{ vendor: "a", qty: 2, total: 200_000, sku: "s1" }]);
    const returns: AnalyticsReturn[] = [
      {
        orderId: o.id,
        status: "refunded",
        lines: [{ sku: "s1", quantity: 1, reason: "too_small" }],
      },
      // Still on its way back: not counted yet.
      { orderId: o.id, status: "requested", lines: [{ sku: "s1", quantity: 1, reason: "other" }] },
    ];
    const a = shopAnalytics({
      orders: [o],
      returns,
      vendorId: "a",
      now: NOW,
      days: 30,
      commissionPercent: 5,
    });
    expect(a.totals).toMatchObject({
      gross: 200_000,
      refunded: 100_000,
      net: 100_000,
      returnedUnits: 1,
    });
    expect(a.totals.returnRate).toBe(0.5);
    expect(a.returnReasons).toEqual([{ reason: "too_small", units: 1 }]);
  });

  it("treats a refunded order as fully returned", () => {
    const a = shopAnalytics({
      orders: [order([{ vendor: "a", total: 300_000 }], { status: "refunded" })],
      returns: [],
      vendorId: "a",
      now: NOW,
      days: 30,
      commissionPercent: 5,
    });
    expect(a.totals.net).toBe(0);
    expect(a.payout).toBe(0);
  });

  it("buckets days in Cairo time", () => {
    // 23:30 UTC on the 8th is already the 9th in Cairo.
    expect(dayKey(new Date("2026-12-08T23:30:00Z"))).toBe("2026-12-09");
    const a = shopAnalytics({
      orders: [order([{ vendor: "a" }], { placedAt: new Date("2026-12-08T23:30:00Z") })],
      returns: [],
      vendorId: "a",
      now: NOW,
      days: 7,
      commissionPercent: 5,
    });
    expect(a.daily).toHaveLength(7);
    expect(a.daily.find((d) => d.date === "2026-12-09")?.orders).toBe(1);
  });
});

describe("the market, anonymised", () => {
  const categoryOf = (id: string) => (id.startsWith("d") ? "women/dresses" : "men/shirts");

  it(`shows nothing until ${MARKET_MIN_SHOPS} shops have sold`, () => {
    const orders = [1, 2, 3, 4, 5].map(() =>
      order([
        { vendor: "a", product: "d1" },
        { vendor: "b", product: "d2" },
      ]),
    );
    expect(marketAnalytics({ orders, returns: [], categoryOf, now: NOW, days: 30 }).enough).toBe(
      false,
    );
  });

  it("hides a category fewer shops sell in, even when the market has enough", () => {
    const dresses = ["a", "b", "c"].flatMap((v) =>
      [1, 2].map(() => order([{ vendor: v, product: `d-${v}` }])),
    );
    const shirts = [1, 2, 3, 4, 5].map(() => order([{ vendor: "a", product: "s1" }]));
    const market = marketAnalytics({
      orders: [...dresses, ...shirts],
      returns: [],
      categoryOf,
      now: NOW,
      days: 30,
    });
    expect(market.enough).toBe(true);
    expect(market.categories.map((c) => c.key)).toEqual(["women/dresses"]);
    // Shares still count every sale, so the visible ones never add up to a hidden shop's sales.
    expect(market.categories[0]?.share).toBeCloseTo(6 / 11);
  });

  it("gives price bands, typical price and growth per category", () => {
    const orders = ["a", "b", "c"].flatMap((v) => [
      order([{ vendor: v, product: `d-${v}`, total: 40_000 }]),
      order([{ vendor: v, product: `d-${v}`, total: 150_000 }]),
    ]);
    const before = ["a", "b", "c"].map((v) =>
      order([{ vendor: v, product: `d-${v}` }], { placedAt: daysAgo(40) }),
    );
    const [dresses] = marketAnalytics({
      orders: [...orders, ...before],
      returns: [],
      categoryOf,
      now: NOW,
      days: 30,
    }).categories;
    expect(dresses?.bands).toEqual([0.5, 0, 0.5, 0, 0]);
    expect(dresses?.medianPrice).toBe(95_000);
    expect(dresses?.growth).toBe(1);
  });

  it("puts prices in bands", () => {
    expect([49_999, 50_000, 150_000, 399_999, 400_000].map(priceBand)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("the marketplace, for the team", () => {
  it("earns commission on merchants' sales, not on Texora's own catalogue", () => {
    const orders = [order([{ vendor: "a", total: 200_000 }]), order([{ total: 1_000_000 }])];
    const all = marketplaceAnalytics({
      orders,
      returns: [],
      categoryOf: () => null,
      now: NOW,
      days: 30,
      commissionPercent: 5,
    });
    expect(all.totals.net).toBe(1_200_000);
    expect(all.commission).toBe(10_000);
    expect(all.sellingMerchants).toBe(1);
    expect(all.merchants.map((m) => [m.vendorId, m.commission])).toEqual([
      [HOUSE, 0],
      ["a", 10_000],
    ]);
  });
});

it("accepts only the offered periods", () => {
  expect([parsePeriod("7"), parsePeriod("90"), parsePeriod("365"), parsePeriod(undefined)]).toEqual(
    [7, 90, 30, 30],
  );
});
