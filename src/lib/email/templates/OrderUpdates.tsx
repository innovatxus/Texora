import { formatMoney } from "@/lib/format/money";
import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailItems,
  EmailLayout,
  EmailText,
  type EmailItem,
} from "./Layout";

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

/** Rows and follow-up lines that explain where refunded money goes. */
function RefundDetails({ split }: { split: RefundSplit }) {
  const rows: Array<readonly [string, string]> = [];
  if (split.card > 0) rows.push(["Back to your card", formatMoney(split.card)]);
  if (split.giftCard > 0) rows.push(["Back on your gift card", formatMoney(split.giftCard)]);
  if (split.rewards > 0) rows.push(["Back to your rewards", formatMoney(split.rewards)]);
  if (split.storeCredit > 0) rows.push(["As store credit", formatMoney(split.storeCredit)]);
  if (split.manual > 0) rows.push(["Arranged by our team", formatMoney(split.manual)]);
  return (
    <>
      <EmailFacts rows={rows} />
      {split.card > 0 && (
        <EmailText>
          Card refunds usually appear within 5 to 10 business days, depending on your bank.
        </EmailText>
      )}
      {split.storeCredit > 0 && (
        <EmailText>Your store credit code is in a separate email.</EmailText>
      )}
      {split.manual > 0 && (
        <EmailText>
          As you paid on delivery, our customer care team will contact you to arrange how you would
          like to receive this amount.
        </EmailText>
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
          ? `Your order ${orderNumber} is on its way`
          : `Part of your order ${orderNumber} is on its way`
      }
    >
      <EmailHeading>
        {complete ? "Your order is on its way" : "Part of your order is on its way"}
      </EmailHeading>
      <EmailText>
        Good news, {firstName}.{" "}
        {complete
          ? `Order ${orderNumber} has left our warehouse.`
          : `Some items from order ${orderNumber} have left our warehouse; we'll email you again when the rest are on their way.`}
      </EmailText>
      <EmailFacts
        rows={[
          ["Carrier", props.carrier],
          ["Tracking number", props.trackingNumber],
          ...(props.dueOnDelivery > 0
            ? ([["To pay on delivery", formatMoney(props.dueOnDelivery)]] as const)
            : []),
        ]}
      />
      <EmailButton href={props.orderUrl}>Track your order</EmailButton>
      <EmailItems items={props.items} />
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
    <EmailLayout brandName={brandName} preview={`Your order ${orderNumber} has been delivered`}>
      <EmailHeading>Your order has arrived</EmailHeading>
      <EmailText>
        Order <strong>{orderNumber}</strong> has been delivered. We hope you love it, {firstName}.
      </EmailText>
      <EmailText>
        If something isn&apos;t right, you can return unworn items with their tags within{" "}
        {returnWindowDays} days, free of charge, from your order page.
      </EmailText>
      <EmailButton href={props.orderUrl}>View your order</EmailButton>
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
      preview={`Your order ${orderNumber} has been cancelled`}
      footer="Questions about this cancellation? Reply to this email and our customer care team will help."
    >
      <EmailHeading>Your order has been cancelled</EmailHeading>
      <EmailText>
        {firstName}, order <strong>{orderNumber}</strong> has been cancelled and won&apos;t be
        delivered.{" "}
        {refund
          ? `We've refunded ${formatMoney(refund.amount)}.`
          : "You haven't been charged for it."}
      </EmailText>
      {refund && <RefundDetails split={refund.split} />}
      <EmailButton href={props.orderUrl}>View your order</EmailButton>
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
      preview={`A refund of ${formatMoney(amount)} for order ${orderNumber}`}
      footer="Questions about this refund? Reply to this email and our customer care team will help."
    >
      <EmailHeading>Your refund is on its way</EmailHeading>
      <EmailText>
        {firstName}, we&apos;ve refunded <strong>{formatMoney(amount)}</strong>{" "}
        {props.full ? "for" : "towards"} order <strong>{orderNumber}</strong>.
      </EmailText>
      <RefundDetails split={props.split} />
      <EmailButton href={props.orderUrl}>View your order</EmailButton>
    </EmailLayout>
  );
}
