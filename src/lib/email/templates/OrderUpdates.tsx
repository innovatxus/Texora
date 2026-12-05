import { formatMoney } from "@/lib/format/money";
import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailItems,
  EmailLayout,
  EmailNotice,
  EmailProgress,
  EmailSignoff,
  EmailText,
  type EmailItem,
} from "./Layout";

const ORDER_STAGES = ["Confirmed", "Shipped", "Delivered"] as const;

/** Where a refund goes, in minor units: as worked out by the refund policy. */
export interface RefundSplit {
  card: number;
  giftCard: number;
  rewards: number;
  /** Paid back by the customer care team (pay on delivery orders). */
  manual: number;
  /** Paid as store credit on a new gift card, emailed separately. */
  storeCredit: number;
}

/** A panel of where refunded money goes, the total, and what happens next. */
function RefundDetails({ split, amount }: { split: RefundSplit; amount: number }) {
  const rows: Array<readonly [string, string]> = [];
  if (split.card > 0) rows.push(["Back to your card", formatMoney(split.card)]);
  if (split.giftCard > 0) rows.push(["Back on your gift card", formatMoney(split.giftCard)]);
  if (split.rewards > 0) rows.push(["Back to your rewards", formatMoney(split.rewards)]);
  if (split.storeCredit > 0) rows.push(["As store credit", formatMoney(split.storeCredit)]);
  if (split.manual > 0) rows.push(["Arranged by our team", formatMoney(split.manual)]);
  return (
    <>
      <EmailFacts rows={rows} total={["Refund total", formatMoney(amount)]} />
      {split.card > 0 && (
        <EmailText small>
          Card refunds usually appear within 5 to 10 business days, depending on your bank.
        </EmailText>
      )}
      {split.storeCredit > 0 && (
        <EmailText small>Your store credit code is in a separate email.</EmailText>
      )}
      {split.manual > 0 && (
        <EmailNotice title="We'll be in touch">
          As you paid on delivery, our customer care team will contact you to arrange how you would
          like to receive this amount.
        </EmailNotice>
      )}
    </>
  );
}

/** Texora shipped a parcel: tracking, the items in it, and what's left to pay. */
export function OrderShippedEmail(props: {
  brandName: string;
  firstName: string;
  orderNumber: string;
  carrier: string;
  trackingNumber: string;
  /** True when this parcel completes the order. */
  complete: boolean;
  items: readonly EmailItem[];
  /** Pay on delivery: the amount to have ready for the courier. */
  dueOnDelivery: number;
  orderUrl: string;
}) {
  const { brandName, firstName, orderNumber, complete } = props;
  return (
    <EmailLayout
      brandName={brandName}
      preview={
        complete
          ? `Order ${orderNumber} is on its way with ${props.carrier}.`
          : `Part of order ${orderNumber} is on its way with ${props.carrier}.`
      }
    >
      <EmailHeading eyebrow={`Order ${orderNumber}`}>
        {complete ? "Your order is on its way" : "Part of your order is on its way"}
      </EmailHeading>
      <EmailText>
        Good news, {firstName}.{" "}
        {complete
          ? "Your order has left our warehouse and is with the courier."
          : "Some of your items have left our warehouse. We'll email you again when the rest are on their way."}
      </EmailText>
      <EmailProgress stages={ORDER_STAGES} current={1} />
      <EmailFacts
        rows={[
          ["Carrier", props.carrier],
          ["Tracking number", props.trackingNumber],
        ]}
      />
      {props.dueOnDelivery > 0 && (
        <EmailNotice
          tone="warning"
          title={`To pay on delivery: ${formatMoney(props.dueOnDelivery)}`}
        >
          Please have this amount ready for the courier when your parcel arrives.
        </EmailNotice>
      )}
      <EmailButton href={props.orderUrl}>Track your order</EmailButton>
      <EmailItems title={complete ? "In your parcel" : "In this parcel"} items={props.items} />
    </EmailLayout>
  );
}

/** Every parcel has arrived: a thank-you, and how to return within the window. */
export function OrderDeliveredEmail(props: {
  brandName: string;
  firstName: string;
  orderNumber: string;
  returnWindowDays: number;
  orderUrl: string;
}) {
  const { brandName, firstName, orderNumber, returnWindowDays } = props;
  return (
    <EmailLayout
      brandName={brandName}
      preview={`Order ${orderNumber} has been delivered. We hope you love it.`}
    >
      <EmailHeading eyebrow={`Order ${orderNumber}`}>Your order has arrived</EmailHeading>
      <EmailText>
        We hope you love it, {firstName}. Everything in your order has been delivered.
      </EmailText>
      <EmailProgress stages={ORDER_STAGES} current={2} />
      <EmailButton href={props.orderUrl}>View your order</EmailButton>
      <EmailNotice title={`Free returns within ${returnWindowDays} days`}>
        If something isn&apos;t right, return unworn items with their tags from your order page.
        We&apos;ll collect them from your door, free of charge.
      </EmailNotice>
      <EmailSignoff brandName={brandName} />
    </EmailLayout>
  );
}

/** The order was cancelled before it shipped, with any refund explained. */
export function OrderCancelledEmail(props: {
  brandName: string;
  firstName: string;
  orderNumber: string;
  /** What was refunded; null when nothing had been paid yet. */
  refund: { amount: number; split: RefundSplit } | null;
  orderUrl: string;
}) {
  const { brandName, firstName, orderNumber, refund } = props;
  return (
    <EmailLayout
      brandName={brandName}
      preview={`Order ${orderNumber} has been cancelled${refund ? ` and ${formatMoney(refund.amount)} refunded` : ""}.`}
      footer="Questions about this cancellation? Reply to this email and our customer care team will help."
    >
      <EmailHeading eyebrow={`Order ${orderNumber}`}>Your order has been cancelled</EmailHeading>
      <EmailText>
        {firstName}, your order has been cancelled and won&apos;t be delivered.{" "}
        {refund
          ? `We've refunded ${formatMoney(refund.amount)}; here's where it's going.`
          : "You haven't been charged for it."}
      </EmailText>
      {refund && <RefundDetails split={refund.split} amount={refund.amount} />}
      <EmailButton href={props.orderUrl} variant="secondary">
        View your order
      </EmailButton>
    </EmailLayout>
  );
}

/** Money went back for an order (goodwill, price adjustment, missing item). */
export function OrderRefundedEmail(props: {
  brandName: string;
  firstName: string;
  orderNumber: string;
  amount: number;
  split: RefundSplit;
  /** True when the whole order has now been refunded. */
  full: boolean;
  orderUrl: string;
}) {
  const { brandName, firstName, orderNumber, amount } = props;
  return (
    <EmailLayout
      brandName={brandName}
      preview={`We've refunded ${formatMoney(amount)} for order ${orderNumber}.`}
      footer="Questions about this refund? Reply to this email and our customer care team will help."
    >
      <EmailHeading eyebrow={`Order ${orderNumber}`}>Your refund is on its way</EmailHeading>
      <EmailText>
        {firstName}, we&apos;ve refunded <strong>{formatMoney(amount)}</strong>{" "}
        {props.full ? "for your whole order" : "towards your order"}.
      </EmailText>
      <RefundDetails split={props.split} amount={amount} />
      <EmailButton href={props.orderUrl} variant="secondary">
        View your order
      </EmailButton>
    </EmailLayout>
  );
}
