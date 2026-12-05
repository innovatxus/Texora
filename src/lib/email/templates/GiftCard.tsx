import { Column, Row, Section, Text } from "@react-email/components";
import { formatMoney } from "@/lib/format/money";
import {
  EMAIL_COLORS,
  EMAIL_DISPLAY,
  EmailButton,
  EmailCode,
  EmailFacts,
  EmailHeading,
  EmailLayout,
  EmailNotice,
  EmailSteps,
  EmailText,
} from "./Layout";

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

/** The gift card itself: military green, the wordmark and the amount in the display serif. */
function GiftCardVisual({
  brandName,
  amount,
  label,
}: {
  brandName: string;
  amount: number;
  label: string;
}) {
  return (
    <Section
      style={{
        backgroundColor: EMAIL_COLORS.brand,
        border: `1px solid ${EMAIL_COLORS.brandStrong}`,
        margin: "8px 0 16px",
        padding: "26px 28px 24px",
      }}
    >
      <Row>
        <Column>
          <Text
            style={{
              color: EMAIL_COLORS.canvas,
              fontFamily: EMAIL_DISPLAY,
              fontSize: 18,
              letterSpacing: "0.32em",
              lineHeight: "22px",
              margin: 0,
              textTransform: "uppercase",
            }}
          >
            {brandName}
          </Text>
        </Column>
        <Column align="right">
          <Text
            style={{
              color: EMAIL_COLORS.brandTint,
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: "0.22em",
              lineHeight: "22px",
              margin: 0,
              textTransform: "uppercase",
            }}
          >
            {label}
          </Text>
        </Column>
      </Row>
      <Text
        className="tx-amount"
        style={{
          color: EMAIL_COLORS.canvas,
          fontFamily: EMAIL_DISPLAY,
          fontSize: 52,
          fontVariantNumeric: "lining-nums",
          lineHeight: "56px",
          margin: "44px 0 0",
        }}
      >
        {formatMoney(amount)}
      </Text>
    </Section>
  );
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
          ? `Your ${formatMoney(props.amount)} ${props.brandName} store credit is ready to spend.`
          : `${props.senderName} sent you a ${formatMoney(props.amount)} ${props.brandName} gift card.`
      }
      footer="Keep your code safe: anyone with it can spend the balance."
    >
      <EmailHeading eyebrow={storeCredit ? "Store credit" : `From ${props.senderName}`}>
        {storeCredit
          ? `Your store credit, ${props.recipientName}`
          : `A gift for you, ${props.recipientName}`}
      </EmailHeading>
      <EmailText>
        {storeCredit
          ? `Here's your ${props.brandName} store credit.`
          : `${props.senderName} sent you a ${props.brandName} gift card.`}{" "}
        Spend it on anything in the shop, in one go or across several orders.
      </EmailText>
      {props.message && (
        <Text
          style={{
            borderLeft: `2px solid ${EMAIL_COLORS.brand}`,
            color: EMAIL_COLORS.ink,
            fontFamily: EMAIL_DISPLAY,
            fontSize: 20,
            fontStyle: "italic",
            lineHeight: "29px",
            margin: "4px 0 24px",
            paddingLeft: 18,
          }}
        >
          &ldquo;{props.message}&rdquo;
          {!storeCredit && (
            <>
              <br />
              <span style={{ color: EMAIL_COLORS.subtle, fontSize: 15, fontStyle: "normal" }}>
                — {props.senderName}
              </span>
            </>
          )}
        </Text>
      )}
      <GiftCardVisual
        brandName={props.brandName}
        amount={props.amount}
        label={storeCredit ? "Store credit" : "E-gift card"}
      />
      <EmailCode label="Your code" code={props.code} note={`Valid until ${props.expiresOn}`} />
      <EmailButton href={props.shopUrl}>Start shopping</EmailButton>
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
      preview={`Your ${formatMoney(props.amount)} gift card for ${props.recipientName} is confirmed.`}
    >
      <EmailHeading eyebrow="Gift card confirmed">Your gift is on its way</EmailHeading>
      <EmailText>
        Thank you. Your payment is confirmed, and we&apos;ll deliver the gift card by email on the
        date you chose.
      </EmailText>
      <EmailFacts
        rows={[
          ["For", props.recipientName],
          ["Sent to", props.recipientEmail],
          ["Delivery date", props.deliverOn],
        ]}
        total={["Gift card value", formatMoney(props.amount)]}
      />
      <EmailNotice>You can check its status from your account at any time.</EmailNotice>
      <EmailButton href={props.statusUrl}>View your purchase</EmailButton>
    </EmailLayout>
  );
}
