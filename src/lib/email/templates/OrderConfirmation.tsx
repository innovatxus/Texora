import { TAX_LABEL } from "@/lib/pricing/tax";
import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailInfoColumns,
  EmailItems,
  EmailLayout,
  EmailProgress,
  EmailSignoff,
  EmailText,
} from "./Layout";
import { et } from "../locale";

export interface OrderConfirmationProps {
  brandName: string;
  orderNumber: string;
  firstName: string;
  orderUrl: string;
  lines: Array<{ name: string; detail: string; quantity: number; lineTotal: number }>;
  totals: {
    subtotal: number;
    discount: number;
    shipping: number;
    tax: number;
    giftCard: number;
    rewards: number;
    total: number;
  };
  delivery: string;
  paymentNote: string;
}

/** Order confirmation email: progress, items, totals, delivery and payment, with a link to the order. */
export function OrderConfirmationEmail(props: OrderConfirmationProps) {
  const { brandName, orderNumber, firstName, orderUrl, lines, totals, delivery, paymentNote } =
    props;
  const rows: Array<readonly [string, string]> = [["Subtotal", et.money(totals.subtotal)]];
  if (totals.discount > 0) rows.push(["Discounts", `−${et.money(totals.discount)}`]);
  rows.push(["Shipping", totals.shipping === 0 ? et("Free") : et.money(totals.shipping)]);
  rows.push([TAX_LABEL, et.money(totals.tax)]);
  if (totals.giftCard > 0) rows.push(["Gift card", `−${et.money(totals.giftCard)}`]);
  if (totals.rewards > 0) rows.push(["Rewards", `−${et.money(totals.rewards)}`]);

  return (
    <EmailLayout
      brandName={brandName}
      preview={et.plural(
        lines.length,
        "Order {orderNumber} is confirmed. {total}, {count} item.",
        "Order {orderNumber} is confirmed. {total}, {count} items.",
        { orderNumber, total: et.money(totals.total) },
      )}
      footer="Free returns within 15 days of delivery (final sale items excluded)."
    >
      <EmailHeading eyebrow={et("Order {orderNumber}", { orderNumber: orderNumber })}>
        {et("Thank you, {firstName}", { firstName: firstName })}
      </EmailHeading>
      <EmailText>
        {et(
          "Your order is confirmed and we're getting it ready. We'll email you again with tracking as soon as it ships.",
        )}
      </EmailText>
      <EmailProgress stages={["Confirmed", "Shipped", "Delivered"]} current={0} />
      <EmailButton href={orderUrl}>{et("View your order")}</EmailButton>

      <EmailItems
        title={et("Your order")}
        items={lines.map((line) => ({
          name: line.name,
          detail: line.detail,
          quantity: line.quantity,
          price: et.money(line.lineTotal),
        }))}
      />
      <EmailFacts rows={rows} total={["Total", et.money(totals.total)]} />

      <EmailInfoColumns
        columns={[
          { label: "Delivery", value: delivery },
          { label: "Payment", value: paymentNote },
        ]}
      />
      <EmailSignoff brandName={brandName} />
    </EmailLayout>
  );
}
