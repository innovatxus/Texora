import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { createElement } from "react";
import { brand } from "@/config/brand";
import type { CARRIERS } from "@/config/merchant";
import { ActionError } from "@/lib/actions/run-action";
import { writeAuditLog } from "@/lib/audit/log";
import { paginate, parseSnapshot, type Page, type PageRequest } from "@/lib/data/firestore";
import { getOrder } from "@/lib/data/orders";
import { sendEmail } from "@/lib/email/send";
import { OrderProgressEmail, type ProgressUpdate } from "@/lib/email/templates/MerchantOrder";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { logger } from "@/lib/observability/logger";
import { emailOrderDelivered, itemsOf, orderPageUrl } from "@/lib/orders/customer-updates";
import { orderSchema, type FulfilmentStage, type Order } from "@/lib/validation/commerce";
import {
  MERCHANT_STAGE_LABELS,
  canMoveTo,
  everythingDelivered,
  merchantOrderView,
  statusAfterShipment,
  type MerchantOrderView,
} from "./orders";
import type { MerchantActor } from "./shop-service";
import { emailTranslator } from "@/lib/email/locale";

const orders = () => getFirebaseAdmin().db.collection("orders");

/**
 * The merchant's orders, newest first, cursor-paginated. Scoped on the
 * server by `vendorIds` (never a client filter); unpaid card orders are left
 * out until payment succeeds.
 */
export async function listMerchantOrders(
  vendorId: string,
  page: PageRequest,
): Promise<Page<MerchantOrderView>> {
  const base = orders().where("vendorIds", "array-contains", vendorId);
  const result = await paginate(base, [{ field: "placedAt", direction: "desc" }], page, (d) => {
    const order = parseSnapshot(orderSchema, d);
    if (!order || order.status === "pending_payment") return null;
    return merchantOrderView(order, vendorId);
  });
  return result;
}

/** One order as the merchant sees it; null (shown as not found) when it has none of their lines. */
export async function getMerchantOrder(
  vendorId: string,
  orderId: string,
): Promise<MerchantOrderView | null> {
  const order = await getOrder(orderId);
  if (!order || order.status === "pending_payment" || !order.vendorIds.includes(vendorId))
    return null;
  return merchantOrderView(order, vendorId);
}

export interface FulfilmentUpdate {
  /** Move to this step; omit to only change the expected delivery. */
  stage?: FulfilmentStage;
  /** Required to ship: the parcel's carrier and tracking number. */
  carrier?: (typeof CARRIERS)[number];
  trackingNumber?: string;
  /** When the items should arrive. */
  expectedTo?: Date;
}

/**
 * A merchant's update on their part of an order: received, preparing, ready
 * to ship, shipped (a parcel with carrier and tracking, D-069) or delivered,
 * and the expected delivery. The team sees it on the order; the customer on
 * their tracking page and by email (preparing, shipped, delivered and a new
 * delivery date). Once every parcel from every seller has arrived the order
 * is delivered, as when the team marks it.
 */
export async function updateFulfilment(
  actor: MerchantActor,
  orderId: string,
  update: FulfilmentUpdate,
  now = new Date(),
): Promise<MerchantOrderView> {
  const ref = orders().doc(orderId);
  const vendorId = actor.vendorId;
  const by = { uid: actor.session.uid, role: actor.session.role };

  const result = await getFirebaseAdmin().db.runTransaction(async (tx) => {
    const order = parseSnapshot(orderSchema, await tx.get(ref));
    const view = order ? merchantOrderView(order, vendorId) : null;
    if (
      !order ||
      !view ||
      !order.vendorIds.includes(vendorId) ||
      order.status === "pending_payment"
    )
      throw new ActionError("not_found", "We couldn't find that order.");
    if (view.stage === "cancelled") throw new ActionError("conflict", "This order was cancelled.");

    const stage = update.stage;
    if (stage && !canMoveTo(view.stage, stage)) {
      throw new ActionError(
        "conflict",
        stage === "delivered"
          ? "Mark the items shipped before they can be delivered."
          : "This order has already moved past that step.",
      );
    }
    if (!stage && view.stage === "delivered")
      throw new ActionError("conflict", "These items were already delivered.");
    if (stage === "shipped" && (!update.carrier || !update.trackingNumber))
      throw new ActionError("conflict", "Add the carrier and tracking number.");

    const changes: Record<string, unknown> = { updatedAt: now };
    let status: Order["status"] = order.status;
    let shipments = order.shipments;
    let deliveredWhole = false;

    if (stage === "shipped") {
      shipments = [
        ...shipments,
        {
          id: `${orderId}-s${order.shipments.length + 1}`,
          carrier: update.carrier ?? "",
          trackingNumber: update.trackingNumber ?? "",
          skus: view.unshipped,
          status: "in_transit",
          shippedAt: now,
        },
      ];
      status = statusAfterShipment(order, view.unshipped);
    } else if (stage === "delivered") {
      const own = new Set(view.lines.map((l) => l.sku));
      shipments = shipments.map((s) =>
        s.skus.every((sku) => own.has(sku)) && s.status !== "delivered"
          ? { ...s, status: "delivered", deliveredAt: now }
          : s,
      );
      deliveredWhole = everythingDelivered({ lines: order.lines, shipments });
      if (deliveredWhole) {
        status = "delivered";
        // As when the team marks it delivered: cash on delivery has been collected.
        changes.payments = order.payments.map((p) =>
          p.provider === "cod" && p.status === "pending" ? { ...p, status: "captured" } : p,
        );
      }
    } else if (stage && order.status === "placed" && stage !== "received") {
      status = "processing";
    }
    if (shipments !== order.shipments) changes.shipments = shipments;
    if (status !== order.status) {
      changes.status = status;
      changes.statusHistory = FieldValue.arrayUnion({
        status,
        at: now,
        by,
        note: `${MERCHANT_STAGE_LABELS[stage ?? view.stage]} · ${view.lines[0]?.shopName ?? "merchant"}`,
      });
    }

    const previous = order.fulfilment?.[vendorId];
    const expectedTo = update.expectedTo ?? previous?.expectedTo;
    // Only the delivery date changed: a merchant who hadn't confirmed yet has now.
    const nextStageValue: FulfilmentStage =
      stage ?? (view.stage === "new" ? "received" : view.stage);
    const entry = {
      stage: nextStageValue,
      at: now,
      by,
      ...(!stage && update.expectedTo ? { expectedTo: update.expectedTo } : {}),
    };
    changes[`fulfilment.${vendorId}`] = {
      stage: nextStageValue,
      ...(expectedTo ? { expectedTo } : {}),
      history: [...(previous?.history ?? []), entry].slice(-50),
      updatedAt: now,
    };
    tx.update(ref, changes);

    await writeAuditLog(
      {
        actor: actor.session,
        action: stage ? "orders.merchant_stage" : "orders.merchant_expected_delivery",
        target: { type: "order", id: orderId },
        before: { stage: view.stage, status: order.status },
        after: {
          stage: nextStageValue,
          status,
          ...(update.expectedTo ? { expectedTo: update.expectedTo.toISOString() } : {}),
          ...(stage === "shipped"
            ? {
                carrier: update.carrier,
                trackingNumber: update.trackingNumber,
                skus: view.unshipped,
              }
            : {}),
        },
      },
      tx,
    );
    return { order: { ...order, status, shipments }, view, deliveredWhole, expectedTo };
  });

  await tellCustomer(orderId, update, result).catch((error: unknown) =>
    logger.error("merchant.progress_email_failed", { orderId, error }),
  );
  const view = await getMerchantOrder(vendorId, orderId);
  if (!view) throw new ActionError("not_found", "We couldn't find that order.");
  return view;
}

/** Ships the merchant's unshipped items in one parcel (kept for callers that only ship). */
export function markShipped(
  actor: MerchantActor,
  orderId: string,
  shipment: { carrier: (typeof CARRIERS)[number]; trackingNumber: string; expectedTo?: Date },
  now = new Date(),
): Promise<MerchantOrderView> {
  return updateFulfilment(actor, orderId, { stage: "shipped", ...shipment }, now);
}

/** The customer hears about preparing, shipping, delivery and a new delivery date. */
async function tellCustomer(
  orderId: string,
  update: FulfilmentUpdate,
  result: {
    order: Order;
    view: MerchantOrderView;
    deliveredWhole: boolean;
    expectedTo: Date | undefined;
  },
) {
  const { order, view } = result;
  if (update.stage === "delivered" && result.deliveredWhole) {
    await emailOrderDelivered(order);
    return;
  }
  const kind: ProgressUpdate | null =
    update.stage === "preparing" || update.stage === "shipped" || update.stage === "delivered"
      ? update.stage
      : !update.stage && update.expectedTo
        ? "expected"
        : null;
  if (!kind) return;
  const locale = order.locale ?? "en";
  const t = emailTranslator(locale);
  const whole = order.vendorIds.length === 1 && order.lines.every((l) => l.vendorId);
  const subject = {
    preparing: "Your {brand} order {number} is being prepared",
    shipped: whole
      ? "Your {brand} order {number} has shipped"
      : "Part of your {brand} order {number} has shipped",
    delivered: "Part of your {brand} order {number} has been delivered",
    expected: "A new delivery date for your {brand} order {number}",
  }[kind];
  await sendEmail({
    to: order.email,
    locale,
    subject: t(subject, { brand: brand.name, number: order.number }),
    kind: `merchant_${kind}`,
    ref: orderId,
    template: createElement(OrderProgressEmail, {
      brandName: brand.name,
      orderNumber: order.number,
      update: kind,
      whole,
      items: itemsOf(view.lines, undefined, locale),
      ...(result.expectedTo
        ? {
            expected: t.date(result.expectedTo, { weekday: "long", day: "numeric", month: "long" }),
          }
        : {}),
      ...(kind === "shipped"
        ? { carrier: update.carrier, trackingNumber: update.trackingNumber }
        : {}),
      link: orderPageUrl(orderId, locale),
    }),
  });
}
