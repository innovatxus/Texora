import "server-only";
import { createElement, type ReactElement } from "react";
import { brand } from "@/config/brand";
import { sendEmail } from "@/lib/email/send";
import type { EmailItem } from "@/lib/email/templates/Layout";
import {
  OrderCancelledEmail,
  OrderDeliveredEmail,
  OrderRefundedEmail,
  OrderShippedEmail,
  type RefundSplit,
} from "@/lib/email/templates/OrderUpdates";
import {
  ReturnDeclinedEmail,
  ReturnReceivedEmail,
  ReturnRefundedEmail,
} from "@/lib/email/templates/ReturnUpdates";
import { clientEnv } from "@/lib/env/client";
import { logger } from "@/lib/observability/logger";
import { RETURN_WINDOW_DAYS } from "@/lib/returns/policy";
import { returnPageUrl } from "@/lib/returns/request-return";
import type { Order, Return } from "@/lib/validation";
import { orderAccessToken } from "./token";

/**
 * Emails that tell the customer what the team did to their order or return
 * in the back office. Each one is sent after the change is saved; a failed
 * send is logged and never undoes the change.
 */

/** Signed link to the order's page (works for guests too). */
export function orderPageUrl(orderId: string): string {
  const url = new URL(`/orders/${orderId}`, clientEnv.NEXT_PUBLIC_SITE_URL);
  url.searchParams.set("t", orderAccessToken(orderId));
  return url.toString();
}

const firstNameOf = (order: Pick<Order, "shippingAddress">) => order.shippingAddress.firstName;

/** Order lines as email items, optionally only some SKUs. */
export function itemsOf(lines: Order["lines"], skus?: readonly string[]): EmailItem[] {
  return lines
    .filter((l) => !skus || skus.includes(l.sku))
    .map((l) => ({
      name: l.name,
      detail: `${l.colorName} · Size ${l.size.replace("x", " × ")}`,
      quantity: l.quantity,
    }));
}

/** Items being returned, named from the order's lines. */
function returnItems(record: Pick<Return, "lines">, orderLines: Order["lines"]): EmailItem[] {
  return record.lines.map((l) => {
    const line = orderLines.find((o) => o.sku === l.sku);
    return {
      name: line?.name ?? l.sku,
      detail: line ? `${line.colorName} · Size ${line.size.replace("x", " × ")}` : "",
      quantity: l.quantity,
    };
  });
}

async function deliver(message: {
  to: string;
  subject: string;
  kind: string;
  ref: string;
  template: ReactElement;
}): Promise<boolean> {
  try {
    await sendEmail(message);
    return true;
  } catch (error) {
    logger.error("customer_update.email_failed", { kind: message.kind, ref: message.ref, error });
    return false;
  }
}

/** A parcel left with the carrier. */
export function emailOrderShipped(
  order: Order,
  shipment: { carrier: string; trackingNumber: string; skus: readonly string[] },
  complete: boolean,
): Promise<boolean> {
  const dueOnDelivery = complete
    ? order.payments
        .filter((p) => p.provider === "cod" && p.status === "pending")
        .reduce((sum, p) => sum + p.amount, 0)
    : 0;
  return deliver({
    to: order.email,
    subject: complete
      ? `Your ${brand.name} order ${order.number} is on its way`
      : `Part of your ${brand.name} order ${order.number} is on its way`,
    kind: "order_shipped",
    ref: order.id,
    template: createElement(OrderShippedEmail, {
      brandName: brand.name,
      firstName: firstNameOf(order),
      orderNumber: order.number,
      carrier: shipment.carrier,
      trackingNumber: shipment.trackingNumber,
      complete,
      items: itemsOf(order.lines, shipment.skus),
      dueOnDelivery,
      orderUrl: orderPageUrl(order.id),
    }),
  });
}

/** Every parcel arrived. */
export function emailOrderDelivered(order: Order): Promise<boolean> {
  return deliver({
    to: order.email,
    subject: `Your ${brand.name} order ${order.number} has been delivered`,
    kind: "order_delivered",
    ref: order.id,
    template: createElement(OrderDeliveredEmail, {
      brandName: brand.name,
      firstName: firstNameOf(order),
      orderNumber: order.number,
      returnWindowDays: RETURN_WINDOW_DAYS,
      orderUrl: orderPageUrl(order.id),
    }),
  });
}

/** The order was cancelled; `refund` is what went back, if anything was paid. */
export function emailOrderCancelled(
  order: Order,
  refund: { amount: number; split: RefundSplit } | null,
): Promise<boolean> {
  return deliver({
    to: order.email,
    subject: `Your ${brand.name} order ${order.number} has been cancelled`,
    kind: "order_cancelled",
    ref: order.id,
    template: createElement(OrderCancelledEmail, {
      brandName: brand.name,
      firstName: firstNameOf(order),
      orderNumber: order.number,
      refund,
      orderUrl: orderPageUrl(order.id),
    }),
  });
}

/** Money went back for the order. */
export function emailOrderRefunded(
  order: Order,
  refund: { amount: number; split: RefundSplit; full: boolean },
): Promise<boolean> {
  return deliver({
    to: order.email,
    subject: `Your ${brand.name} refund for order ${order.number}`,
    kind: "order_refunded",
    ref: order.id,
    template: createElement(OrderRefundedEmail, {
      brandName: brand.name,
      firstName: firstNameOf(order),
      orderNumber: order.number,
      amount: refund.amount,
      split: refund.split,
      full: refund.full,
      orderUrl: orderPageUrl(order.id),
    }),
  });
}

/** Staff declined the return request. */
export function emailReturnDeclined(
  record: Return,
  orderLines: Order["lines"],
  reason: string,
): Promise<boolean> {
  return deliver({
    to: record.email,
    subject: `An update on your ${brand.name} return ${record.number}`,
    kind: "return_declined",
    ref: record.id,
    template: createElement(ReturnDeclinedEmail, {
      brandName: brand.name,
      returnNumber: record.number,
      orderNumber: record.orderNumber,
      reason,
      items: returnItems(record, orderLines),
      returnUrl: returnPageUrl(record.orderId, record.id),
    }),
  });
}

/** The parcel arrived and was checked. */
export function emailReturnReceived(record: Return, orderLines: Order["lines"]): Promise<boolean> {
  return deliver({
    to: record.email,
    subject: `We've received your ${brand.name} return ${record.number}`,
    kind: "return_received",
    ref: record.id,
    template: createElement(ReturnReceivedEmail, {
      brandName: brand.name,
      returnNumber: record.number,
      orderNumber: record.orderNumber,
      items: returnItems(record, orderLines),
      refundEstimate: record.refundEstimate,
      refundTo: record.refundTo,
      returnUrl: returnPageUrl(record.orderId, record.id),
    }),
  });
}

/** The return was refunded to the original payment (store credit has its own email). */
export function emailReturnRefunded(
  record: Return,
  amount: number,
  split: RefundSplit,
): Promise<boolean> {
  return deliver({
    to: record.email,
    subject: `Your ${brand.name} refund for return ${record.number}`,
    kind: "return_refunded",
    ref: record.id,
    template: createElement(ReturnRefundedEmail, {
      brandName: brand.name,
      returnNumber: record.number,
      orderNumber: record.orderNumber,
      amount,
      card: split.card,
      manual: split.manual,
      balances: split.giftCard + split.rewards,
      returnUrl: returnPageUrl(record.orderId, record.id),
    }),
  });
}
