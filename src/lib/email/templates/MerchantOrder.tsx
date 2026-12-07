import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailItems,
  EmailLayout,
  EmailProgress,
  EmailText,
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
      preview={`New order ${orderNumber}: ${count} ${count === 1 ? "item" : "items"} to ship.`}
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
      preview={`Part of order ${orderNumber} is on its way with ${carrier}.`}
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
