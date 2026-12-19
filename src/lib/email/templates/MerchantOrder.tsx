import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailItems,
  EmailLayout,
  EmailProgress,
  EmailText,
  type EmailItem,
} from "./Layout";
import { et } from "../locale";
import { rich } from "@/i18n/rich";

/** To a merchant when an order with their items is placed (their lines only). */
export function MerchantNewOrderEmail({
  brandName,
  orderNumber,
  lines,
  link,
}: {
  brandName: string;
  orderNumber: string;
  lines: ReadonlyArray<{ name: string; detail: string }>;
  link: string;
}) {
  const count = lines.length;
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={et.plural(
        count,
        "New order {orderNumber}: {count} item to ship.",
        "New order {orderNumber}: {count} items to ship.",
        { orderNumber },
      )}
    >
      <EmailHeading eyebrow={et("New order")}>{et("You've made a sale")}</EmailHeading>
      <EmailText>
        {rich(
          et.plural(
            count,
            "Order {order} includes an item from your shop. Pack and ship within your processing time, then add the tracking number in the portal.",
            "Order {order} includes {count} items from your shop. Pack and ship within your processing time, then add the tracking number in the portal.",
          ),
          { order: <strong>{orderNumber}</strong> },
        )}
      </EmailText>
      {/* `detail` already holds colour, size and quantity. */}
      <EmailItems title={et("To ship")} items={lines} />
      <EmailButton href={link}>{et("View and ship the order")}</EmailButton>
    </EmailLayout>
  );
}

/** To the customer when a merchant ships their part of an order (the shop's name is never shown). */
export function MerchantShippedEmail({
  brandName,
  orderNumber,
  carrier,
  trackingNumber,
  link,
}: {
  brandName: string;
  orderNumber: string;
  carrier: string;
  trackingNumber: string;
  link: string;
}) {
  return (
    <EmailLayout
      brandName={brandName}
      preview={et("Part of order {orderNumber} is on its way with {carrier}.", {
        orderNumber,
        carrier,
      })}
    >
      <EmailHeading eyebrow={et("Order {orderNumber}", { orderNumber: orderNumber })}>
        {et("Part of your order is on its way")}
      </EmailHeading>
      <EmailText>
        {et(
          "Some of your items have shipped. We'll email you again as the rest of your order moves.",
        )}
      </EmailText>
      <EmailProgress stages={["Confirmed", "Shipped", "Delivered"]} current={1} />
      <EmailFacts
        rows={[
          ["Carrier", carrier],
          ["Tracking number", trackingNumber],
        ]}
      />
      <EmailButton href={link}>{et("Track your order")}</EmailButton>
    </EmailLayout>
  );
}

/** What changed for the customer's items, sent by a merchant's update. */
export type ProgressUpdate = "preparing" | "shipped" | "delivered" | "expected";

const PROGRESS_STAGES = ["Confirmed", "Preparing", "Shipped", "Delivered"] as const;
const PROGRESS_AT: Record<ProgressUpdate, number> = {
  preparing: 1,
  shipped: 2,
  delivered: 3,
  expected: 2,
};

/**
 * To the customer as a merchant moves their items along: being prepared,
 * shipped (with tracking), delivered, or a new expected delivery date. It
 * names the items, never the shop.
 */
export function OrderProgressEmail({
  brandName,
  orderNumber,
  update,
  whole,
  items,
  expected,
  carrier,
  trackingNumber,
  link,
}: {
  brandName: string;
  orderNumber: string;
  update: ProgressUpdate;
  /** The update covers the whole order, not part of it. */
  whole: boolean;
  items: EmailItem[];
  /** The expected delivery day, already formatted in the email's language. */
  expected?: string;
  carrier?: string;
  trackingNumber?: string;
  link: string;
}) {
  const heading = {
    preparing: whole ? "Your order is being prepared" : "Part of your order is being prepared",
    shipped: whole ? "Your order is on its way" : "Part of your order is on its way",
    delivered: "Part of your order has been delivered",
    expected: "A new delivery date for your order",
  }[update];
  const text = {
    preparing: "The seller has your order and is getting it ready to ship.",
    shipped: "These items have shipped. Track them with the details below.",
    delivered: "These items have arrived. We'll let you know as the rest of your order moves.",
    expected: "The seller updated when these items should reach you.",
  }[update];
  const facts: Array<readonly [string, string]> = [
    ...(carrier ? [[et("Carrier"), carrier] as const] : []),
    ...(trackingNumber ? [[et("Tracking number"), trackingNumber] as const] : []),
    ...(expected && update !== "delivered" ? [[et("Expected delivery"), expected] as const] : []),
  ];
  return (
    <EmailLayout brandName={brandName} preview={`${et(heading)} · ${orderNumber}`}>
      <EmailHeading eyebrow={et("Order {orderNumber}", { orderNumber })}>
        {et(heading)}
      </EmailHeading>
      <EmailText>{et(text)}</EmailText>
      <EmailProgress stages={PROGRESS_STAGES} current={PROGRESS_AT[update]} />
      <EmailFacts rows={facts} />
      <EmailItems title={et("Items")} items={items} />
      <EmailButton href={link}>{et("Track your order")}</EmailButton>
    </EmailLayout>
  );
}
