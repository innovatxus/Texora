import { formatMoney } from "@/lib/format/money";
import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailItems,
  EmailLayout,
  EmailNotice,
  EmailProgress,
  EmailText,
  type EmailItem,
} from "./Layout";
import { RETURN_STAGES } from "./ReturnInstructions";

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
      preview={`An update on your return ${returnNumber}: we can't accept it.`}
      footer="If you think we've got this wrong, reply to this email and our customer care team will take another look."
    >
      <EmailHeading eyebrow={`Return ${returnNumber} · Order ${orderNumber}`}>
        We can&apos;t accept this return
      </EmailHeading>
      <EmailText>
        We&apos;ve reviewed your return request and we&apos;re sorry, but we&apos;re unable to
        accept it.
      </EmailText>
      {reason && <EmailNotice title="Why">{reason}</EmailNotice>}
      <EmailNotice tone="warning">
        Please keep the items and don&apos;t send them back to us.
      </EmailNotice>
      <EmailItems title="Items in the request" items={props.items} />
      <EmailButton href={props.returnUrl} variant="secondary">
        View your return
      </EmailButton>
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
    <EmailLayout
      brandName={brandName}
      preview={`We've received return ${returnNumber}. Your refund is next.`}
    >
      <EmailHeading eyebrow={`Return ${returnNumber} · Order ${orderNumber}`}>
        We&apos;ve received your return
      </EmailHeading>
      <EmailText>
        Your parcel has arrived and we&apos;ve checked the items. Your refund{" "}
        {props.refundTo === "store_credit" ? "as store credit" : "to your original payment method"}{" "}
        will be on its way within 5 business days, and we&apos;ll email you when it&apos;s sent.
      </EmailText>
      <EmailProgress stages={RETURN_STAGES} current={1} />
      <EmailFacts
        rows={[
          [
            "Refunded to",
            props.refundTo === "store_credit" ? "Store credit" : "Your original payment method",
          ],
        ]}
        total={["Expected refund", formatMoney(props.refundEstimate)]}
      />
      <EmailItems title="Items received" items={props.items} />
      <EmailButton href={props.returnUrl} variant="secondary">
        View your return
      </EmailButton>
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
  const rows: Array<readonly [string, string]> = [];
  if (props.card > 0) rows.push(["Back to your card", formatMoney(props.card)]);
  if (props.balances > 0)
    rows.push(["Back on your gift card or rewards", formatMoney(props.balances)]);
  if (props.manual > 0) rows.push(["Arranged by our team", formatMoney(props.manual)]);
  return (
    <EmailLayout
      brandName={brandName}
      preview={`We've refunded ${formatMoney(amount)} for return ${returnNumber}.`}
      footer="Questions about this refund? Reply to this email and our customer care team will help."
    >
      <EmailHeading eyebrow={`Return ${returnNumber} · Order ${orderNumber}`}>
        Your refund is on its way
      </EmailHeading>
      <EmailText>
        We&apos;ve refunded <strong>{formatMoney(amount)}</strong> for your return. Thank you for
        shopping with us.
      </EmailText>
      <EmailProgress stages={RETURN_STAGES} current={2} />
      <EmailFacts rows={rows} total={["Refund total", formatMoney(amount)]} />
      {props.card > 0 && (
        <EmailText small>
          Card refunds usually appear within 5 to 10 business days, depending on your bank.
        </EmailText>
      )}
      {props.manual > 0 && (
        <EmailNotice title="We'll be in touch">
          As you paid on delivery, our customer care team will contact you to arrange how you would
          like to receive this amount.
        </EmailNotice>
      )}
      <EmailButton href={props.returnUrl} variant="secondary">
        View your return
      </EmailButton>
    </EmailLayout>
  );
}
