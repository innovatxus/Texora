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
import { et } from "../locale";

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
      preview={et("An update on your return {returnNumber}: we can't accept it.", { returnNumber })}
      footer="If you think we've got this wrong, reply to this email and our customer care team will take another look."
    >
      <EmailHeading
        eyebrow={et("Return {returnNumber} · Order {orderNumber}", {
          returnNumber: returnNumber,
          orderNumber: orderNumber,
        })}
      >
        {et("We can't accept this return")}
      </EmailHeading>
      <EmailText>
        {et("We've reviewed your return request and we're sorry, but we're unable to accept it.")}
      </EmailText>
      {reason && <EmailNotice title={et("Why")}>{<>{reason}</>}</EmailNotice>}
      <EmailNotice tone="warning">
        {et("Please keep the items and don't send them back to us.")}
      </EmailNotice>
      <EmailItems title={et("Items in the request")} items={props.items} />
      <EmailButton href={props.returnUrl} variant="secondary">
        {et("View your return")}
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
      preview={et("We've received return {returnNumber}. Your refund is next.", { returnNumber })}
    >
      <EmailHeading
        eyebrow={et("Return {returnNumber} · Order {orderNumber}", {
          returnNumber: returnNumber,
          orderNumber: orderNumber,
        })}
      >
        {et("We've received your return")}
      </EmailHeading>
      <EmailText>
        {et("Your parcel has arrived and we've checked the items. Your refund")}{" "}
        {props.refundTo === "store_credit"
          ? et("as store credit")
          : et("to your original payment method")}{" "}
        {et("will be on its way within 5 business days, and we'll email you when it's sent.")}
      </EmailText>
      <EmailProgress stages={RETURN_STAGES} current={1} />
      <EmailFacts
        rows={[
          [
            "Refunded to",
            props.refundTo === "store_credit"
              ? et("Store credit")
              : et("Your original payment method"),
          ],
        ]}
        total={["Expected refund", et.money(props.refundEstimate)]}
      />
      <EmailItems title={et("Items received")} items={props.items} />
      <EmailButton href={props.returnUrl} variant="secondary">
        {et("View your return")}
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
  if (props.card > 0) rows.push(["Back to your card", et.money(props.card)]);
  if (props.balances > 0)
    rows.push(["Back on your gift card or rewards", et.money(props.balances)]);
  if (props.manual > 0) rows.push(["Arranged by our team", et.money(props.manual)]);
  return (
    <EmailLayout
      brandName={brandName}
      preview={et("We've refunded {amount} for return {returnNumber}.", {
        amount: et.money(amount),
        returnNumber,
      })}
      footer="Questions about this refund? Reply to this email and our customer care team will help."
    >
      <EmailHeading
        eyebrow={et("Return {returnNumber} · Order {orderNumber}", {
          returnNumber: returnNumber,
          orderNumber: orderNumber,
        })}
      >
        {et("Your refund is on its way")}
      </EmailHeading>
      <EmailText>
        {et("We've refunded")} <strong>{et.money(amount)}</strong>{" "}
        {et("for your return. Thank you for shopping with us.")}
      </EmailText>
      <EmailProgress stages={RETURN_STAGES} current={2} />
      <EmailFacts rows={rows} total={["Refund total", et.money(amount)]} />
      {props.card > 0 && (
        <EmailText small>
          {et("Card refunds usually appear within 5 to 10 business days, depending on your bank.")}
        </EmailText>
      )}
      {props.manual > 0 && (
        <EmailNotice title={et("We'll be in touch")}>
          {et(
            "As you paid on delivery, our customer care team will contact you to arrange how you would like to receive this amount.",
          )}
        </EmailNotice>
      )}
      <EmailButton href={props.returnUrl} variant="secondary">
        {et("View your return")}
      </EmailButton>
    </EmailLayout>
  );
}
