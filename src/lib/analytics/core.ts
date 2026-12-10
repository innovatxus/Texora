/**
 * Sales analytics as pure functions over orders and returns, so the sums,
 * the scoping to one shop and the privacy rules are unit tested.
 *
 * Money is in cents. Days are Cairo calendar days. A sale counts once its
 * order is paid or committed (cash on delivery): never while awaiting card
 * payment, and never once cancelled.
 */
import { TIME_ZONE } from "@/config/locale";
import type { Order, OrderStatus, Return } from "@/lib/validation";

export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];

export function parsePeriod(value: unknown): Period {
  const n = Number(value);
  return (PERIODS as readonly number[]).includes(n) ? (n as Period) : 30;
}

const COUNTED: ReadonlySet<OrderStatus> = new Set([
  "placed",
  "processing",
  "partially_shipped",
  "shipped",
  "delivered",
  "partially_refunded",
  "refunded",
]);

/** Return statuses where the items are back with the seller. */
const RETURNED: ReadonlySet<Return["status"]> = new Set([
  "received",
  "inspected",
  "refunded",
  "closed",
]);

/** Price bands in cents (EGP 500, 1,000, 2,000, 4,000). */
export const PRICE_BANDS = [50_000, 100_000, 200_000, 400_000] as const;

export function priceBand(unitPaid: number): number {
  const i = PRICE_BANDS.findIndex((edge) => unitPaid < edge);
  return i === -1 ? PRICE_BANDS.length : i;
}

/** Texora's own catalogue, for lines without a merchant. */
export const HOUSE = "texora";

export type AnalyticsOrder = Pick<
  Order,
  "id" | "status" | "placedAt" | "lines" | "shippingAddress"
>;
export type AnalyticsReturn = Pick<Return, "orderId" | "status" | "lines">;

const DAY_MS = 86_400_000;
const cairoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const dayKey = (d: Date) => cairoDay.format(d);

/** The current and the previous window of `days` days, ending now. */
export function windows(now: Date, days: number) {
  const start = new Date(now.getTime() - days * DAY_MS);
  return { start, previousStart: new Date(start.getTime() - days * DAY_MS), end: now };
}

/** One sold line, flattened, with what came back of it. */
export interface Sale {
  orderId: string;
  placedAt: Date;
  vendorId: string;
  productId: string;
  name: string;
  size: string;
  color: string;
  region: string;
  units: number;
  /** What the shopper paid for the line, after discounts. */
  revenue: number;
  /** Price per unit actually paid. */
  unitPaid: number;
  returnedUnits: number;
  refunded: number;
  returnReasons: Partial<Record<Return["lines"][number]["reason"], number>>;
}

/**
 * Every counted line in [from, to), with returns matched by SKU. A fully
 * refunded order (cancelled after payment) counts as entirely refunded.
 */
export function salesBetween(
  orders: readonly AnalyticsOrder[],
  returns: readonly AnalyticsReturn[],
  from: Date,
  to: Date,
): Sale[] {
  const back = new Map<string, Map<string, AnalyticsReturn["lines"]>>();
  for (const r of returns) {
    if (!RETURNED.has(r.status)) continue;
    const bySku = back.get(r.orderId) ?? new Map<string, AnalyticsReturn["lines"]>();
    for (const line of r.lines) bySku.set(line.sku, [...(bySku.get(line.sku) ?? []), line]);
    back.set(r.orderId, bySku);
  }
  const sales: Sale[] = [];
  for (const order of orders) {
    if (!COUNTED.has(order.status) || order.placedAt < from || order.placedAt >= to) continue;
    for (const line of order.lines) {
      const unitPaid = line.quantity > 0 ? line.lineTotal / line.quantity : 0;
      const returned = back.get(order.id)?.get(line.sku) ?? [];
      const reasons: Sale["returnReasons"] = {};
      let returnedUnits = 0;
      for (const r of returned) {
        returnedUnits += r.quantity;
        reasons[r.reason] = (reasons[r.reason] ?? 0) + r.quantity;
      }
      if (order.status === "refunded") returnedUnits = line.quantity;
      returnedUnits = Math.min(returnedUnits, line.quantity);
      sales.push({
        orderId: order.id,
        placedAt: order.placedAt,
        vendorId: line.vendorId ?? HOUSE,
        productId: line.productId,
        name: line.name,
        size: line.size,
        color: line.colorName,
        region: order.shippingAddress.region,
        units: line.quantity,
        revenue: line.lineTotal,
        unitPaid,
        returnedUnits,
        refunded: Math.round(unitPaid * returnedUnits),
        returnReasons: reasons,
      });
    }
  }
  return sales;
}

export interface Totals {
  /** Paid for items, after discounts. */
  gross: number;
  refunded: number;
  net: number;
  orders: number;
  units: number;
  returnedUnits: number;
  /** Share of units that came back, 0–1. */
  returnRate: number;
  averageOrder: number;
}

export function totalsOf(sales: readonly Sale[]): Totals {
  const gross = sales.reduce((s, x) => s + x.revenue, 0);
  const refunded = sales.reduce((s, x) => s + x.refunded, 0);
  const units = sales.reduce((s, x) => s + x.units, 0);
  const returnedUnits = sales.reduce((s, x) => s + x.returnedUnits, 0);
  const orders = new Set(sales.map((x) => x.orderId)).size;
  return {
    gross,
    refunded,
    net: gross - refunded,
    orders,
    units,
    returnedUnits,
    returnRate: units > 0 ? returnedUnits / units : 0,
    // Whole pounds: an average reads better without piastres.
    averageOrder: orders > 0 ? Math.round(gross / orders / 100) * 100 : 0,
  };
}

/** Change from the previous period as a fraction (0.25 = +25%); null without a base. */
export function change(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null;
}

export interface DayPoint {
  date: string;
  revenue: number;
  orders: number;
}

export function daily(sales: readonly Sale[], now: Date, days: number): DayPoint[] {
  const points = new Map<string, { revenue: number; orders: Set<string> }>();
  for (let i = days - 1; i >= 0; i -= 1)
    points.set(dayKey(new Date(now.getTime() - i * DAY_MS)), { revenue: 0, orders: new Set() });
  for (const s of sales) {
    const p = points.get(dayKey(s.placedAt));
    if (!p) continue;
    p.revenue += s.revenue - s.refunded;
    p.orders.add(s.orderId);
  }
  return [...points].map(([date, p]) => ({ date, revenue: p.revenue, orders: p.orders.size }));
}

export interface Row {
  key: string;
  label: string;
  units: number;
  revenue: number;
  /** Share of all units in the breakdown, 0–1. */
  share: number;
}

/** Units and revenue grouped by a key, biggest first. */
export function breakdown(
  sales: readonly Sale[],
  keyOf: (s: Sale) => string,
  labelOf: (s: Sale) => string = keyOf,
  limit = 8,
): Row[] {
  const groups = new Map<string, Row>();
  let all = 0;
  for (const s of sales) {
    const key = keyOf(s);
    const row = groups.get(key) ?? { key, label: labelOf(s), units: 0, revenue: 0, share: 0 };
    row.units += s.units;
    row.revenue += s.revenue - s.refunded;
    groups.set(key, row);
    all += s.units;
  }
  return [...groups.values()]
    .map((r) => ({ ...r, share: all > 0 ? r.units / all : 0 }))
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
    .slice(0, limit);
}

/** Returned units per reason, most common first. */
export function returnReasons(sales: readonly Sale[]): Array<{ reason: string; units: number }> {
  const counts = new Map<string, number>();
  for (const s of sales)
    for (const [reason, n] of Object.entries(s.returnReasons))
      counts.set(reason, (counts.get(reason) ?? 0) + (n ?? 0));
  return [...counts]
    .map(([reason, units]) => ({ reason, units }))
    .sort((a, b) => b.units - a.units);
}

const addTo = (list: number[], i: number, n: number) => {
  list[i] = (list[i] ?? 0) + n;
};

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const at = (i: number) => sorted[i] ?? 0;
  return sorted.length % 2 ? at(mid) : Math.round((at(mid - 1) + at(mid)) / 2);
}

// ------------------------------------------------------------------ shop

export interface ShopAnalytics {
  days: number;
  totals: Totals;
  previous: Totals;
  commission: number;
  payout: number;
  daily: DayPoint[];
  products: Row[];
  sizes: Row[];
  colors: Row[];
  regions: Row[];
  categories: Row[];
  /** Price per unit paid, per category (median), to compare with the market. */
  medianPrices: Record<string, number>;
  /** Share of own units per price band (PRICE_BANDS). */
  bands: number[];
  returnReasons: Array<{ reason: string; units: number }>;
}

/** One shop's own sales: only its lines, never another seller's. */
export function shopAnalytics(input: {
  orders: readonly AnalyticsOrder[];
  returns: readonly AnalyticsReturn[];
  vendorId: string;
  now: Date;
  days: number;
  commissionPercent: number;
  categoryOf?: (productId: string) => string | null;
}): ShopAnalytics {
  const { start, previousStart, end } = windows(input.now, input.days);
  const own = (from: Date, to: Date) =>
    salesBetween(input.orders, input.returns, from, to).filter(
      (s) => s.vendorId === input.vendorId,
    );
  const sales = own(start, end);
  const totals = totalsOf(sales);
  const commission = Math.round((totals.net * input.commissionPercent) / 100);
  const categoryOf = (s: Sale) => input.categoryOf?.(s.productId) ?? "";
  const byCategory = new Map<string, number[]>();
  const bands = PRICE_BANDS.map(() => 0).concat(0);
  for (const s of sales) {
    const prices = byCategory.get(categoryOf(s)) ?? [];
    prices.push(...Array<number>(s.units).fill(s.unitPaid));
    byCategory.set(categoryOf(s), prices);
    addTo(bands, priceBand(s.unitPaid), s.units);
  }
  return {
    days: input.days,
    totals,
    previous: totalsOf(own(previousStart, start)),
    commission,
    payout: totals.net - commission,
    daily: daily(sales, input.now, input.days),
    products: breakdown(
      sales,
      (s) => s.productId,
      (s) => s.name,
      10,
    ),
    sizes: breakdown(sales, (s) => s.size),
    colors: breakdown(sales, (s) => s.color),
    regions: breakdown(sales, (s) => s.region),
    categories: breakdown(sales, categoryOf, categoryOf, 20),
    medianPrices: Object.fromEntries([...byCategory].map(([k, v]) => [k, median(v)])),
    bands: bands.map((n) => (totals.units > 0 ? n / totals.units : 0)),
    returnReasons: returnReasons(sales),
  };
}

// ---------------------------------------------------------------- market

/**
 * Market figures are shown only where enough shops sell, so no single
 * shop's sales can be read from them.
 */
export const MARKET_MIN_SHOPS = 3;
export const MARKET_MIN_ORDERS = 5;

export interface MarketCategory {
  /** Category path joined with "/", e.g. "women/dresses". */
  key: string;
  units: number;
  share: number;
  /** Change in units from the previous period; null without a base. */
  growth: number | null;
  medianPrice: number;
  returnRate: number;
  /** Share of units per price band (PRICE_BANDS), 0–1 each. */
  bands: number[];
  sizes: Array<{ label: string; share: number }>;
  colors: Array<{ label: string; share: number }>;
}

export interface MarketAnalytics {
  days: number;
  /** False when too few shops sold to show anything. */
  enough: boolean;
  units: number;
  orders: number;
  averageOrder: number;
  shops: number;
  categories: MarketCategory[];
  regions: Array<{ key: string; share: number }>;
  sizes: Array<{ label: string; share: number }>;
  colors: Array<{ label: string; share: number }>;
}

const shares = (sales: readonly Sale[], keyOf: (s: Sale) => string, limit: number) =>
  breakdown(sales, keyOf, keyOf, limit).map((r) => ({ label: r.label, share: r.share }));

const enoughShops = (sales: readonly Sale[]) =>
  new Set(sales.map((s) => s.vendorId)).size >= MARKET_MIN_SHOPS &&
  new Set(sales.map((s) => s.orderId)).size >= MARKET_MIN_ORDERS;

/**
 * The whole marketplace, anonymised: shares, medians and trends per
 * category, never a shop's name or a figure from fewer than
 * MARKET_MIN_SHOPS shops.
 */
export function marketAnalytics(input: {
  orders: readonly AnalyticsOrder[];
  returns: readonly AnalyticsReturn[];
  categoryOf: (productId: string) => string | null;
  now: Date;
  days: number;
}): MarketAnalytics {
  const { start, previousStart, end } = windows(input.now, input.days);
  const sales = salesBetween(input.orders, input.returns, start, end);
  const before = salesBetween(input.orders, input.returns, previousStart, start);
  const totals = totalsOf(sales);
  const empty: MarketAnalytics = {
    days: input.days,
    enough: false,
    units: 0,
    orders: 0,
    averageOrder: 0,
    shops: 0,
    categories: [],
    regions: [],
    sizes: [],
    colors: [],
  };
  if (!enoughShops(sales)) return empty;

  const byCategory = new Map<string, Sale[]>();
  for (const s of sales) {
    const key = input.categoryOf(s.productId);
    if (key) byCategory.set(key, [...(byCategory.get(key) ?? []), s]);
  }
  const unitsBefore = new Map<string, number>();
  for (const s of before) {
    const key = input.categoryOf(s.productId);
    if (key) unitsBefore.set(key, (unitsBefore.get(key) ?? 0) + s.units);
  }

  const categories: MarketCategory[] = [];
  for (const [key, group] of byCategory) {
    if (!enoughShops(group)) continue;
    const t = totalsOf(group);
    const bands = PRICE_BANDS.map(() => 0).concat(0);
    for (const s of group) addTo(bands, priceBand(s.unitPaid), s.units);
    categories.push({
      key,
      units: t.units,
      share: totals.units > 0 ? t.units / totals.units : 0,
      growth: change(t.units, unitsBefore.get(key) ?? 0),
      medianPrice: median(group.flatMap((s) => Array<number>(s.units).fill(s.unitPaid))),
      returnRate: t.returnRate,
      bands: bands.map((n) => (t.units > 0 ? n / t.units : 0)),
      sizes: shares(group, (s) => s.size, 6),
      colors: shares(group, (s) => s.color, 6),
    });
  }
  categories.sort((a, b) => b.units - a.units);

  return {
    days: input.days,
    enough: true,
    units: totals.units,
    orders: totals.orders,
    averageOrder: totals.averageOrder,
    shops: new Set(sales.map((s) => s.vendorId)).size,
    categories,
    regions: breakdown(
      sales,
      (s) => s.region,
      (s) => s.region,
      10,
    ).map((r) => ({
      key: r.key,
      share: r.share,
    })),
    sizes: shares(sales, (s) => s.size, 8),
    colors: shares(sales, (s) => s.color, 8),
  };
}

// ----------------------------------------------------------- marketplace

export interface MerchantRow {
  vendorId: string;
  totals: Totals;
  commission: number;
  growth: number | null;
}

export interface MarketplaceAnalytics {
  days: number;
  totals: Totals;
  previous: Totals;
  commission: number;
  sellingMerchants: number;
  daily: DayPoint[];
  merchants: MerchantRow[];
  categories: Row[];
  regions: Row[];
  products: Row[];
  returnReasons: Array<{ reason: string; units: number }>;
}

/** Everything, for the Texora team: per merchant, commission included. */
export function marketplaceAnalytics(input: {
  orders: readonly AnalyticsOrder[];
  returns: readonly AnalyticsReturn[];
  categoryOf: (productId: string) => string | null;
  now: Date;
  days: number;
  commissionPercent: number;
}): MarketplaceAnalytics {
  const { start, previousStart, end } = windows(input.now, input.days);
  const sales = salesBetween(input.orders, input.returns, start, end);
  const before = salesBetween(input.orders, input.returns, previousStart, start);
  const fee = (sold: readonly Sale[]) =>
    Math.round(
      (totalsOf(sold.filter((s) => s.vendorId !== HOUSE)).net * input.commissionPercent) / 100,
    );

  const vendors = new Map<string, Sale[]>();
  for (const s of sales) vendors.set(s.vendorId, [...(vendors.get(s.vendorId) ?? []), s]);
  const merchants: MerchantRow[] = [...vendors]
    .map(([vendorId, own]) => {
      const totals = totalsOf(own);
      return {
        vendorId,
        totals,
        commission: vendorId === HOUSE ? 0 : fee(own),
        growth: change(totals.net, totalsOf(before.filter((s) => s.vendorId === vendorId)).net),
      };
    })
    .sort((a, b) => b.totals.net - a.totals.net);

  return {
    days: input.days,
    totals: totalsOf(sales),
    previous: totalsOf(before),
    commission: fee(sales),
    sellingMerchants: merchants.filter((m) => m.vendorId !== HOUSE).length,
    daily: daily(sales, input.now, input.days),
    merchants,
    categories: breakdown(sales, (s) => input.categoryOf(s.productId) ?? "", undefined, 12),
    regions: breakdown(sales, (s) => s.region, undefined, 12),
    products: breakdown(
      sales,
      (s) => s.productId,
      (s) => s.name,
      10,
    ),
    returnReasons: returnReasons(sales),
  };
}
