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
import { et } from "../locale";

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
  if (split.card > 0) rows.push(["Back to your card", et.money(split.card)]);
  if (split.giftCard > 0) rows.push(["Back on your gift card", et.money(split.giftCard)]);
  if (split.rewards > 0) rows.push(["Back to your rewards", et.money(split.rewards)]);
  if (split.storeCredit > 0) rows.push(["As store credit", et.money(split.storeCredit)]);
  if (split.manual > 0) rows.push(["Arranged by our team", et.money(split.manual)]);
  return (
    <>
      <EmailFacts rows={rows} total={["Refund total", et.money(amount)]} />
      {split.card > 0 && (
        <EmailText small>
          {et("Card refunds usually appear within 5 to 10 business days, depending on your bank.")}
        </EmailText>
      )}
      {split.storeCredit > 0 && (
        <EmailText small>{et("Your store credit code is in a separate email.")}</EmailText>
      )}
      {split.manual > 0 && (
        <EmailNotice title={et("We'll be in touch")}>
          {et(
            "As you paid on delivery, our customer care team will contact you to arrange how you would like to receive this amount.",
          )}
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
          ? et("Order {orderNumber} is on its way with {carrier}.", {
              orderNumber,
              carrier: props.carrier,
            })
          : et("Part of order {orderNumber} is on its way with {carrier}.", {
              orderNumber,
              carrier: props.carrier,
            })
      }
    >
      <EmailHeading eyebrow={et("Order {orderNumber}", { orderNumber: orderNumber })}>
        {complete ? et("Your order is on its way") : et("Part of your order is on its way")}
      </EmailHeading>
      <EmailText>
        {et("Good news,")} {firstName}.{" "}
        {complete
          ? et("Your order has left our warehouse and is with the courier.")
          : et(
              "Some of your items have left our warehouse. We'll email you again when the rest are on their way.",
            )}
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
          title={et("To pay on delivery: {value1}", { value1: et.money(props.dueOnDelivery) })}
        >
          {et("Please have this amount ready for the courier when your parcel arrives.")}
        </EmailNotice>
      )}
      <EmailButton href={props.orderUrl}>{et("Track your order")}</EmailButton>
      <EmailItems
        title={complete ? et("In your parcel") : et("In this parcel")}
        items={props.items}
      />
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
      preview={et("Order {orderNumber} has been delivered. We hope you love it.", { orderNumber })}
    >
      <EmailHeading eyebrow={et("Order {orderNumber}", { orderNumber: orderNumber })}>
        {et("Your order has arrived")}
      </EmailHeading>
      <EmailText>
        {et("We hope you love it,")} {firstName}
        {et(". Everything in your order has been delivered.")}
      </EmailText>
      <EmailProgress stages={ORDER_STAGES} current={2} />
      <EmailButton href={props.orderUrl}>{et("View your order")}</EmailButton>
      <EmailNotice
        title={et("Free returns within {returnWindowDays} days", {
          returnWindowDays: returnWindowDays,
        })}
      >
        {et(
          "If something isn't right, return unworn items with their tags from your order page. We'll collect them from your door, free of charge.",
        )}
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
      preview={
        refund
          ? et("Order {orderNumber} has been cancelled and {amount} refunded.", {
              orderNumber,
              amount: et.money(refund.amount),
            })
          : et("Order {orderNumber} has been cancelled.", { orderNumber })
      }
      footer="Questions about this cancellation? Reply to this email and our customer care team will help."
    >
      <EmailHeading eyebrow={et("Order {orderNumber}", { orderNumber: orderNumber })}>
        {et("Your order has been cancelled")}
      </EmailHeading>
      <EmailText>
        {firstName}
        {et(", your order has been cancelled and won't be delivered.")}{" "}
        {refund
          ? et("We've refunded {value1}; here's where it's going.", {
              value1: et.money(refund.amount),
            })
          : et("You haven't been charged for it.")}
      </EmailText>
      {refund && <RefundDetails split={refund.split} amount={refund.amount} />}
      <EmailButton href={props.orderUrl} variant="secondary">
        {et("View your order")}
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
      preview={et("We've refunded {amount} for order {orderNumber}.", {
        amount: et.money(amount),
        orderNumber,
      })}
      footer="Questions about this refund? Reply to this email and our customer care team will help."
    >
      <EmailHeading eyebrow={et("Order {orderNumber}", { orderNumber: orderNumber })}>
        {et("Your refund is on its way")}
      </EmailHeading>
      <EmailText>
        {firstName}
        {et(", we've refunded")} <strong>{et.money(amount)}</strong>{" "}
        {props.full ? et("for your whole order") : et("towards your order")}.
      </EmailText>
      <RefundDetails split={props.split} amount={amount} />
      <EmailButton href={props.orderUrl} variant="secondary">
        {et("View your order")}
      </EmailButton>
    </EmailLayout>
  );
}
