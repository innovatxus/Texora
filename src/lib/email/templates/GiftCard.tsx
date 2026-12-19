import {
  EmailButton,
  EmailCode,
  EmailFacts,
  EmailGiftCard,
  EmailHeading,
  EmailLayout,
  EmailNotice,
  EmailQuote,
  EmailSteps,
  EmailText,
} from "./Layout";
import { et } from "../locale";

export interface GiftCardEmailProps {
  brandName: string;
  recipientName: string;
  senderName: string;
  message?: string;
  amount: number;
  code: string;
  expiresOn: string;
  shopUrl: string;
}

/**
 * Sent to the recipient on the chosen delivery date. Also used for store
 * credit, where the sender is the brand itself.
 */
export function GiftCardEmail(props: GiftCardEmailProps) {
  const storeCredit = props.senderName === props.brandName;
  return (
    <EmailLayout
      brandName={props.brandName}
      preview={
        storeCredit
          ? et("Your {amount} {brandName} store credit is ready to spend.", {
              amount: et.money(props.amount),
              brandName: props.brandName,
            })
          : et("{senderName} sent you a {amount} {brandName} gift card.", {
              senderName: props.senderName,
              amount: et.money(props.amount),
              brandName: props.brandName,
            })
      }
      footer="Keep your code safe: anyone with it can spend the balance."
    >
      <EmailHeading
        eyebrow={
          storeCredit
            ? et("Store credit")
            : et("From {senderName}", { senderName: props.senderName })
        }
      >
        {storeCredit
          ? et("Your store credit, {recipientName}", { recipientName: props.recipientName })
          : et("A gift for you, {recipientName}", { recipientName: props.recipientName })}
      </EmailHeading>
      <EmailText>
        {storeCredit
          ? et("Here's your {brandName} store credit.", { brandName: props.brandName })
          : et("{senderName} sent you a {brandName} gift card.", {
              senderName: props.senderName,
              brandName: props.brandName,
            })}{" "}
        {et("Spend it on anything in the shop, in one go or across several orders.")}
      </EmailText>
      {props.message && (
        <EmailQuote from={storeCredit ? undefined : props.senderName}>
          {et("“")}
          {props.message}
          {et("”")}
        </EmailQuote>
      )}
      <EmailGiftCard
        brandName={props.brandName}
        amount={et.money(props.amount)}
        caption={storeCredit ? "Store credit" : "E-gift card"}
      />
      <EmailCode
        label={et("Your code")}
        code={props.code}
        note={et("Valid until {expiresOn}", { expiresOn: props.expiresOn })}
      />
      <EmailButton href={props.shopUrl}>{et("Start shopping")}</EmailButton>
      <EmailSteps
        steps={[
          { title: "Choose something you love", body: "Add it to your bag as usual." },
          { title: "Enter your code at checkout", body: "Under “Gift card and rewards”." },
          {
            title: "Spend the rest later",
            body: "Any balance stays on the card until it expires.",
          },
        ]}
      />
    </EmailLayout>
  );
}

export interface GiftCardReceiptProps {
  brandName: string;
  amount: number;
  recipientName: string;
  recipientEmail: string;
  deliverOn: string;
  statusUrl: string;
}

/** Sent to the buyer once payment is confirmed. */
export function GiftCardReceiptEmail(props: GiftCardReceiptProps) {
  return (
    <EmailLayout
      brandName={props.brandName}
      preview={et("Your {amount} gift card for {recipientName} is confirmed.", {
        amount: et.money(props.amount),
        recipientName: props.recipientName,
      })}
    >
      <EmailHeading eyebrow={et("Gift card confirmed")}>
        {et("Your gift is on its way")}
      </EmailHeading>
      <EmailText>
        {et(
          "Thank you. Your payment is confirmed, and we'll deliver the gift card by email on the date you chose.",
        )}
      </EmailText>
      <EmailFacts
        rows={[
          ["For", props.recipientName],
          ["Sent to", props.recipientEmail],
          ["Delivery date", props.deliverOn],
        ]}
        total={["Gift card value", et.money(props.amount)]}
      />
      <EmailNotice>{et("You can check its status from your account at any time.")}</EmailNotice>
      <EmailButton href={props.statusUrl}>{et("View your purchase")}</EmailButton>
    </EmailLayout>
  );
}
