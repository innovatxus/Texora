import { Column, Row, Section, Text } from "@react-email/components";
import { formatMoney } from "@/lib/format/money";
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
  const rows: Array<readonly [string, string]> = [["Subtotal", formatMoney(totals.subtotal)]];
  if (totals.discount > 0) rows.push(["Discounts", `−${formatMoney(totals.discount)}`]);
  rows.push(["Shipping", totals.shipping === 0 ? "Free" : formatMoney(totals.shipping)]);
  rows.push([TAX_LABEL, formatMoney(totals.tax)]);
  if (totals.giftCard > 0) rows.push(["Gift card", `−${formatMoney(totals.giftCard)}`]);
  if (totals.rewards > 0) rows.push(["Rewards", `−${formatMoney(totals.rewards)}`]);

  return (
    <EmailLayout
      brandName={brandName}
      preview={`Order ${orderNumber} is confirmed. ${formatMoney(totals.total)}, ${lines.length} ${lines.length === 1 ? "item" : "items"}.`}
      footer="Free returns within 15 days of delivery (final sale items excluded)."
    >
      <EmailHeading eyebrow={`Order ${orderNumber}`}>Thank you, {firstName}</EmailHeading>
      <EmailText>
        Your order is confirmed and we&apos;re getting it ready. We&apos;ll email you again with
        tracking as soon as it ships.
      </EmailText>
      <EmailProgress stages={["Confirmed", "Shipped", "Delivered"]} current={0} />
      <EmailButton href={orderUrl}>View your order</EmailButton>

      <EmailItems
        title="Your order"
        items={lines.map((line) => ({
          name: line.name,
          detail: line.detail,
          quantity: line.quantity,
          price: formatMoney(line.lineTotal),
        }))}
      />
      <EmailFacts rows={rows} total={["Total", formatMoney(totals.total)]} />

      <Section style={{ margin: "8px 0 0" }}>
        <Row>
          <Column style={{ paddingRight: 16, verticalAlign: "top", width: "50%" }}>
            <InfoBlock label="Delivery" value={delivery} />
          </Column>
          <Column style={{ verticalAlign: "top", width: "50%" }}>
            <InfoBlock label="Payment" value={paymentNote} />
          </Column>
        </Row>
      </Section>
      <EmailSignoff brandName={brandName} />
    </EmailLayout>
  );
}
