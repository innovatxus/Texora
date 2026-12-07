import { Column, Row, Section, Text } from "@react-email/components";
import { TAX_LABEL } from "@/lib/pricing/tax";
import {
  EMAIL_COLORS,
  EmailButton,
  EmailFacts,
  EmailHeading,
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

/** Two side-by-side details (delivery, payment) that stack on narrow screens. */
function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <>
      <Text
        style={{
          color: EMAIL_COLORS.subtle,
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.18em",
          lineHeight: "16px",
          margin: "0 0 6px",
          textTransform: "uppercase",
        }}
      >
        {label}
      </Text>
      <Text style={{ color: EMAIL_COLORS.ink, fontSize: 14, lineHeight: "21px", margin: 0 }}>
        {value}
      </Text>
    </>
  );
}

/** Order confirmation email: progress, items, totals, delivery and payment, with a link to the order. */
export function OrderConfirmationEmail(props: OrderConfirmationProps) {
  const { brandName, orderNumber, firstName, orderUrl, lines, totals, delivery, paymentNote } =
    props;
  const rows: Array<readonly [string, string]> = [["Subtotal", et.money(totals.subtotal)]];
  if (totals.discount > 0) rows.push(["Discounts", `−${et.money(totals.discount)}`]);
  rows.push(["Shipping", totals.shipping === 0 ? "Free" : et.money(totals.shipping)]);
  rows.push([TAX_LABEL, et.money(totals.tax)]);
  if (totals.giftCard > 0) rows.push(["Gift card", `−${et.money(totals.giftCard)}`]);
  if (totals.rewards > 0) rows.push(["Rewards", `−${et.money(totals.rewards)}`]);

  return (
    <EmailLayout
      brandName={brandName}
      preview={`Order ${orderNumber} is confirmed. ${et.money(totals.total)}, ${lines.length} ${lines.length === 1 ? "item" : "items"}.`}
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

      <Section style={{ margin: "8px 0 0" }}>
        <Row>
          <Column style={{ paddingRight: 16, verticalAlign: "top", width: "50%" }}>
            <InfoBlock label={et("Delivery")} value={delivery} />
          </Column>
          <Column style={{ verticalAlign: "top", width: "50%" }}>
            <InfoBlock label={et("Payment")} value={paymentNote} />
          </Column>
        </Row>
      </Section>
      <EmailSignoff brandName={brandName} />
    </EmailLayout>
  );
}
