import { Img, Section, Text } from "@react-email/components";
import {
  EMAIL_COLORS,
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailItems,
  EmailLayout,
  EmailProgress,
  EmailSteps,
  EmailText,
} from "./Layout";
import { et } from "../locale";

export const RETURN_STAGES = ["Approved", "Received", "Refunded"] as const;

export interface ReturnInstructionsProps {
  brandName: string;
  returnNumber: string;
  orderNumber: string;
  returnUrl: string;
  method: "mail" | "store";
  storeName?: string;
  /** Absolute URL of the QR code image (signed route; mail clients block data: URLs). */
  qrImageUrl: string;
  lines: Array<{ name: string; detail: string; quantity: number }>;
  refundEstimate: number;
  refundTo: "original" | "store_credit";
  deadline: string;
}

/** Return approved email: the steps, the QR code, the items and the expected refund. */
export function ReturnInstructionsEmail(props: ReturnInstructionsProps) {
  const { brandName, returnNumber, orderNumber, returnUrl, method, storeName, qrImageUrl } = props;
  const mail = method === "mail";
  return (
    <EmailLayout
      brandName={brandName}
      preview={`Return ${returnNumber} is approved. Please send the items by ${props.deadline}.`}
      footer="Questions about your return? Reply to this email and our customer care team will help."
    >
      <EmailHeading
        eyebrow={et("Return {returnNumber} · Order {orderNumber}", {
          returnNumber: returnNumber,
          orderNumber: orderNumber,
        })}
      >
        {et("Your return is ready")}
      </EmailHeading>
      <EmailText>
        {et("We've approved your return. Here's what to do next; please send the items by")}{" "}
        <strong style={{ color: EMAIL_COLORS.ink }}>{props.deadline}</strong>.
      </EmailText>
      <EmailProgress stages={RETURN_STAGES} current={0} />
      <EmailSteps
        steps={
          mail
            ? [
                {
                  title: "Pack the items",
                  body: "Unworn, with their tags, in the original packaging if you still have it.",
                },
                {
                  title: "Hand them to the courier",
                  body: "A courier will collect the parcel from your address. Show them the code below.",
                },
                {
                  title: "Get your refund",
                  body: "We check the items and refund you within 5 business days of receiving them.",
                },
              ]
            : [
                {
                  title: "Bring the items",
                  body: `To ${storeName ?? "any of our stores"}, unworn and with their tags.`,
                },
                {
                  title: "Show this code at the till",
                  body: "The team will scan it and take the items.",
                },
                {
                  title: "Get your refund",
                  body: "Within 5 business days of the return reaching us.",
                },
              ]
        }
      />
      <Section
        style={{
          border: `1px solid ${EMAIL_COLORS.line}`,
          margin: "4px 0 8px",
          padding: "20px",
          textAlign: "center",
        }}
      >
        <Img
          src={qrImageUrl}
          width="160"
          height="160"
          alt={et("QR code for return {returnNumber}", { returnNumber: returnNumber })}
          style={{ display: "block", margin: "0 auto" }}
        />
        <Text
          style={{
            color: EMAIL_COLORS.subtle,
            fontSize: 12,
            letterSpacing: "0.14em",
            lineHeight: "18px",
            margin: "12px 0 0",
            textTransform: "uppercase",
          }}
        >
          {et("Return {returnNumber}", { returnNumber: returnNumber })}
        </Text>
      </Section>
      <EmailButton href={returnUrl}>{et("View your return")}</EmailButton>
      <EmailItems title={et("Items to return")} items={props.lines} />
      <EmailFacts
        rows={[
          [
            "Refunded to",
            props.refundTo === "store_credit" ? "Store credit" : "Your original payment method",
          ],
        ]}
        total={["Expected refund", et.money(props.refundEstimate)]}
      />
    </EmailLayout>
  );
}
