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

/** Staff declined a return request, with their reason when they gave one. */
export function ReturnDeclinedEmail(props: {
  brandName: string;
  returnNumber: string;
  orderNumber: string;
  /** "Reason for the customer", written by staff. */
  reason: string;
  items: readonly EmailItem[];
  returnUrl: string;
}) {
  const { brandName, returnNumber, orderNumber, reason } = props;
  return (
    <EmailLayout
      brandName={brandName}
      preview={`An update on your return ${returnNumber}`}
      footer="If you think we've got this wrong, reply to this email and our customer care team will take another look."
    >
      <EmailHeading>We can&apos;t accept this return</EmailHeading>
      <EmailText>
        We&apos;ve reviewed return <strong>{returnNumber}</strong> for order {orderNumber}, and
        we&apos;re sorry, but we&apos;re unable to accept it. Please don&apos;t send the items back.
      </EmailText>
      {reason && <EmailFacts rows={[["Reason", reason]]} />}
      <EmailItems items={props.items} />
      <EmailButton href={props.returnUrl}>View your return</EmailButton>
    </EmailLayout>
  );
}

/** The parcel arrived and was checked; the refund is next. */
export function ReturnReceivedEmail(props: {
  brandName: string;
  returnNumber: string;
  orderNumber: string;
  items: readonly EmailItem[];
  refundEstimate: number;
  refundTo: "original" | "store_credit";
  returnUrl: string;
}) {
  const { brandName, returnNumber, orderNumber } = props;
  return (
    <EmailLayout brandName={brandName} preview={`We've received your return ${returnNumber}`}>
      <EmailHeading>We&apos;ve received your return</EmailHeading>
      <EmailText>
        Return <strong>{returnNumber}</strong> for order {orderNumber} has arrived and been checked.
        Your refund of about <strong>{formatMoney(props.refundEstimate)}</strong>{" "}
        {props.refundTo === "store_credit" ? "as store credit" : "to your original payment method"}{" "}
        will be on its way within 5 business days. We&apos;ll email you when it&apos;s sent.
      </EmailText>
      <EmailItems items={props.items} />
      <EmailButton href={props.returnUrl}>View your return</EmailButton>
    </EmailLayout>
  );
}

/** A return was refunded to the original payment. */
export function ReturnRefundedEmail(props: {
  brandName: string;
  returnNumber: string;
  orderNumber: string;
  amount: number;
  /** Paid back to a card. */
  card: number;
  /** Paid back by the customer care team (pay on delivery orders). */
  manual: number;
  /** Put back on a gift card or rewards. */
  balances: number;
  returnUrl: string;
}) {
  const { brandName, returnNumber, orderNumber, amount } = props;
  return (
    <EmailLayout
      brandName={brandName}
      preview={`Your refund for return ${returnNumber}`}
      footer="Questions about this refund? Reply to this email and our customer care team will help."
    >
      <EmailHeading>Your refund is on its way</EmailHeading>
      <EmailText>
        We&apos;ve refunded <strong>{formatMoney(amount)}</strong> for return{" "}
        <strong>{returnNumber}</strong> (order {orderNumber}).
      </EmailText>
      <EmailFacts
        rows={[
          ...(props.card > 0 ? ([["Back to your card", formatMoney(props.card)]] as const) : []),
          ...(props.balances > 0
            ? ([["Back on your gift card or rewards", formatMoney(props.balances)]] as const)
            : []),
          ...(props.manual > 0
            ? ([["Arranged by our team", formatMoney(props.manual)]] as const)
            : []),
        ]}
      />
      {props.card > 0 && (
        <EmailText>
          Card refunds usually appear within 5 to 10 business days, depending on your bank.
        </EmailText>
      )}
      {props.manual > 0 && (
        <EmailText>
          As you paid on delivery, our customer care team will contact you to arrange how you would
          like to receive this amount.
        </EmailText>
      )}
      <EmailButton href={props.returnUrl}>View your return</EmailButton>
    </EmailLayout>
  );
}
