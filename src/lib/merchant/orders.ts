/**
 * A merchant's view of an order: only their own lines, their part's progress
 * and total, and the ship-to address; never payment details or other
 * merchants' items. Pure, so the scoping and the steps are unit tested.
 */
import {
  FULFILMENT_STAGES,
  type Fulfilment,
  type FulfilmentStage,
  type Order,
  type OrderLine,
} from "@/lib/validation/commerce";

/** Where the merchant's part stands: "new" until they confirm they received it. */
export type MerchantStage = "new" | FulfilmentStage | "cancelled";

export const MERCHANT_STAGE_LABELS: Readonly<Record<MerchantStage, string>> = {
  new: "New",
  received: "Received",
  preparing: "Preparing",
  ready: "Ready to ship",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** The same steps as shoppers read them. */
export const SHOPPER_STAGE_LABELS: Readonly<Record<MerchantStage, string>> = {
  new: "Order placed",
  received: "Confirmed by the seller",
  preparing: "Being prepared",
  ready: "Ready to ship",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const rank = (stage: MerchantStage) =>
  stage === "new" ? -1 : stage === "cancelled" ? 99 : FULFILMENT_STAGES.indexOf(stage);

export interface MerchantOrderView {
  id: string;
  number: string;
  placedAt: Date;
  stage: MerchantStage;
  /** Some of the merchant's items are in a parcel, not all. */
  partlyShipped: boolean;
  lines: OrderLine[];
  items: number;
  /** Sum of the merchant's line totals (after discounts), in cents. */
  total: number;
  shippingAddress: Order["shippingAddress"];
  deliveryMethod: Order["delivery"]["method"];
  /** The delivery window promised at checkout. */
  estimated: { from: Date; to: Date };
  /** The merchant's own expected delivery, once given. */
  expectedTo?: Date;
  history: Fulfilment["history"];
  /** Parcels holding any of the merchant's items. */
  shipments: Order["shipments"];
  /** The merchant's SKUs not yet in a parcel. */
  unshipped: string[];
}

/**
 * The merchant's stage: their own update, moved on by their parcels (all
 * shipped is at least "shipped"; all delivered is "delivered").
 */
export function merchantStage(
  order: Pick<Order, "status" | "lines" | "shipments" | "fulfilment">,
  vendorId: string,
): MerchantStage {
  if (order.status === "cancelled" || order.status === "refunded") return "cancelled";
  const own = order.lines.filter((l) => l.vendorId === vendorId).map((l) => l.sku);
  const parcels = order.shipments.filter((s) => s.skus.some((sku) => own.includes(sku)));
  const shipped = new Set(parcels.flatMap((s) => s.skus));
  const allShipped = own.length > 0 && own.every((sku) => shipped.has(sku));
  const recorded: MerchantStage = order.fulfilment?.[vendorId]?.stage ?? "new";
  if (
    allShipped &&
    (parcels.every((s) => s.status === "delivered") || order.status === "delivered")
  )
    return "delivered";
  if (allShipped && rank(recorded) < rank("shipped")) return "shipped";
  return recorded;
}

/** The merchant's part of an order, or null when none of its lines are theirs. */
export function merchantOrderView(order: Order, vendorId: string): MerchantOrderView | null {
  const lines = order.lines.filter((l) => l.vendorId === vendorId);
  if (lines.length === 0) return null;
  const own = new Set(lines.map((l) => l.sku));
  const shipments = order.shipments.filter((s) => s.skus.some((sku) => own.has(sku)));
  const shippedSkus = new Set(shipments.flatMap((s) => s.skus));
  const unshipped = lines.map((l) => l.sku).filter((sku) => !shippedSkus.has(sku));
  const record = order.fulfilment?.[vendorId];

  return {
    id: order.id,
    number: order.number,
    placedAt: order.placedAt,
    stage: merchantStage(order, vendorId),
    partlyShipped: unshipped.length > 0 && unshipped.length < lines.length,
    lines,
    items: lines.reduce((n, l) => n + l.quantity, 0),
    total: lines.reduce((sum, l) => sum + l.lineTotal, 0),
    shippingAddress: order.shippingAddress,
    deliveryMethod: order.delivery.method,
    estimated: { from: order.delivery.estimatedFrom, to: order.delivery.estimatedTo },
    ...(record?.expectedTo ? { expectedTo: record.expectedTo } : {}),
    history: record?.history ?? [],
    shipments,
    unshipped,
  };
}

/**
 * Whether the merchant can move from one stage to another: forward only,
 * skipping is fine (straight to shipped), and delivered only once shipped.
 */
export function canMoveTo(current: MerchantStage, next: FulfilmentStage): boolean {
  if (current === "cancelled" || current === "delivered") return false;
  if (next === "delivered") return current === "shipped";
  return rank(next) > rank(current);
}

/** The next step to offer the merchant, or null when there's nothing left to do. */
export function nextStage(current: MerchantStage): FulfilmentStage | null {
  if (current === "cancelled" || current === "delivered") return null;
  return FULFILMENT_STAGES[rank(current) + 1] ?? null;
}

/** The order status once a merchant's parcel is added: shipped when every line is in a parcel. */
export function statusAfterShipment(
  order: Pick<Order, "lines" | "shipments">,
  newSkus: readonly string[],
): "shipped" | "partially_shipped" {
  const shipped = new Set([...order.shipments.flatMap((s) => s.skus), ...newSkus]);
  return order.lines.every((l) => shipped.has(l.sku)) ? "shipped" : "partially_shipped";
}

/** The whole order has arrived: every line in a parcel, every parcel delivered. */
export function everythingDelivered(order: Pick<Order, "lines" | "shipments">): boolean {
  const shipped = new Set(order.shipments.flatMap((s) => s.skus));
  return (
    order.lines.every((l) => shipped.has(l.sku)) &&
    order.shipments.every((s) => s.status === "delivered")
  );
}
