import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { MERCHANT_FEES } from "@/config/merchant";
import { getListingIndex } from "@/lib/catalog/queries";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import type { Query } from "firebase-admin/firestore";
import {
  marketAnalytics,
  marketplaceAnalytics,
  shopAnalytics,
  windows,
  type AnalyticsOrder,
  type AnalyticsReturn,
  type MarketAnalytics,
  type MarketplaceAnalytics,
  type Period,
  type ShopAnalytics,
} from "./core";

/**
 * Reads only the fields analytics needs. Orders and returns are parsed
 * leniently: an odd record is skipped, never allowed to break the page.
 */
function toOrder(id: string, d: FirebaseFirestore.DocumentData): AnalyticsOrder | null {
  const placedAt = d.placedAt?.toDate?.() as Date | undefined;
  if (!placedAt || !Array.isArray(d.lines)) return null;
  return {
    id,
    status: d.status,
    placedAt,
    lines: (d.lines as AnalyticsOrder["lines"]).filter(
      (l) => typeof l?.lineTotal === "number" && typeof l?.quantity === "number",
    ),
    shippingAddress: {
      region: String(d.shippingAddress?.region ?? ""),
    } as AnalyticsOrder["shippingAddress"],
  };
}

async function readOrders(query: Query): Promise<AnalyticsOrder[]> {
  const snap = await query.select("status", "placedAt", "lines", "shippingAddress.region").get();
  return snap.docs.map((d) => toOrder(d.id, d.data())).filter((o): o is AnalyticsOrder => !!o);
}

async function readReturns(since: Date): Promise<AnalyticsReturn[]> {
  const snap = await getFirebaseAdmin()
    .db.collection("returns")
    .where("createdAt", ">=", since)
    .select("orderId", "status", "lines")
    .get();
  return snap.docs.map((d) => ({
    orderId: String(d.get("orderId")),
    status: d.get("status"),
    lines: (d.get("lines") ?? []) as AnalyticsReturn["lines"],
  }));
}

/** Product → category key ("women/dresses") for everything on sale. */
async function categoryIndex(): Promise<Map<string, string>> {
  const index = await getListingIndex();
  return new Map(index.map((p) => [p.id, p.categoryPath.join("/")]));
}

/** Orders from the start of the previous period, for comparisons. */
const since = (days: number) => windows(new Date(), days).previousStart;

/** A merchant's own sales. Read fresh: the numbers are theirs. */
export async function getShopAnalytics(vendorId: string, days: Period): Promise<ShopAnalytics> {
  const from = since(days);
  const [orders, returns, categories] = await Promise.all([
    readOrders(
      getFirebaseAdmin()
        .db.collection("orders")
        .where("vendorIds", "array-contains", vendorId)
        .where("placedAt", ">=", from)
        .orderBy("placedAt", "desc"),
    ),
    readReturns(from),
    categoryIndex(),
  ]);
  return shopAnalytics({
    orders,
    returns,
    vendorId,
    now: new Date(),
    days,
    commissionPercent: MERCHANT_FEES.commissionPercent,
    categoryOf: (id) => categories.get(id) ?? null,
  });
}

async function allOrders(days: Period) {
  const from = since(days);
  return Promise.all([
    readOrders(getFirebaseAdmin().db.collection("orders").where("placedAt", ">=", from)),
    readReturns(from),
    categoryIndex(),
  ]);
}

/** The anonymised market, the same for every merchant: cached for an hour. */
export async function getMarketAnalytics(days: Period): Promise<MarketAnalytics> {
  "use cache";
  cacheTag("market-analytics");
  cacheLife("hours");
  const [orders, returns, categories] = await allOrders(days);
  return marketAnalytics({
    orders,
    returns,
    categoryOf: (id) => categories.get(id) ?? null,
    now: new Date(),
    days,
  });
}

/** Everything, per merchant, for the Texora team. Read fresh. */
export async function getMarketplaceAnalytics(days: Period): Promise<{
  data: MarketplaceAnalytics;
  shops: Map<string, { id: string; name: string }>;
}> {
  const [[orders, returns, categories], shops] = await Promise.all([
    allOrders(days),
    getFirebaseAdmin().db.collection("shops").select("vendorId", "name").get(),
  ]);
  const byVendor = new Map<string, { id: string; name: string }>();
  for (const s of shops.docs)
    if (!byVendor.has(String(s.get("vendorId"))))
      byVendor.set(String(s.get("vendorId")), { id: s.id, name: String(s.get("name") ?? "") });
  return {
    data: marketplaceAnalytics({
      orders,
      returns,
      categoryOf: (id) => categories.get(id) ?? null,
      now: new Date(),
      days,
      commissionPercent: MERCHANT_FEES.commissionPercent,
    }),
    shops: byVendor,
  };
}

export interface WaitingDemand {
  productId: string;
  name: string;
  /** Shoppers waiting, per size. */
  sizes: Array<{ size: string; waiting: number }>;
  waiting: number;
}

/**
 * Shoppers who asked to hear when a sold-out size is back, for the
 * merchant's own products only: what to restock first.
 */
export async function getRestockDemand(vendorId: string): Promise<WaitingDemand[]> {
  const { db } = getFirebaseAdmin();
  const [products, alerts] = await Promise.all([
    db.collection("products").where("vendorId", "==", vendorId).select("name").get(),
    db
      .collection("notifications")
      .where("type", "==", "back_in_stock")
      .where("status", "==", "pending")
      .select("productId", "sku")
      .get(),
  ]);
  const names = new Map(products.docs.map((p) => [p.id, String(p.get("name") ?? "")]));
  const bySku = new Map<string, { productId: string; waiting: number }>();
  for (const a of alerts.docs) {
    const productId = String(a.get("productId"));
    if (!names.has(productId)) continue;
    const sku = String(a.get("sku"));
    const entry = bySku.get(sku) ?? { productId, waiting: 0 };
    entry.waiting += 1;
    bySku.set(sku, entry);
  }
  if (bySku.size === 0) return [];
  const variants = await db.getAll(
    ...[...bySku.keys()].map((sku) => db.collection("variants").doc(sku)),
    { fieldMask: ["size"] },
  );
  const sizeOf = new Map(variants.map((v) => [v.id, String(v.get("size") ?? v.id)]));
  const byProduct = new Map<string, WaitingDemand>();
  for (const [sku, { productId, waiting }] of bySku) {
    const row = byProduct.get(productId) ?? {
      productId,
      name: names.get(productId) ?? "",
      sizes: [],
      waiting: 0,
    };
    row.sizes.push({ size: sizeOf.get(sku) ?? sku, waiting });
    row.waiting += waiting;
    byProduct.set(productId, row);
  }
  return [...byProduct.values()]
    .map((r) => ({ ...r, sizes: r.sizes.sort((a, b) => b.waiting - a.waiting) }))
    .sort((a, b) => b.waiting - a.waiting)
    .slice(0, 10);
}
