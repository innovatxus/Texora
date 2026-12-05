import { Img, Link, Section, Text } from "@react-email/components";
import { formatMoney } from "@/lib/format/money";
import {
  EMAIL_COLORS,
  EMAIL_DISPLAY,
  EmailButton,
  EmailHeading,
  EmailLayout,
  EmailText,
} from "./Layout";

export interface ProductAlertProps {
  brandName: string;
  kind: "back_in_stock" | "price_drop";
  productName: string;
  productUrl: string;
  imageUrl?: string;
  /** Size that came back (back in stock). */
  size?: string;
  /** Prices in cents (price drop). */
  oldPrice?: number;
  newPrice?: number;
  unsubscribeUrl: string;
}

/** Back-in-stock or price-drop email for one product: the photo leads, then name and price. */
export function ProductAlertEmail(props: ProductAlertProps) {
  const backInStock = props.kind === "back_in_stock";
  const saving =
    !backInStock && props.oldPrice && props.newPrice && props.oldPrice > props.newPrice
      ? Math.round(((props.oldPrice - props.newPrice) / props.oldPrice) * 100)
      : 0;
  return (
    <EmailLayout
      brandName={props.brandName}
      preview={
        backInStock
          ? `${props.productName}${props.size ? ` in size ${props.size}` : ""} is back in stock.`
          : `${props.productName} is now ${formatMoney(props.newPrice ?? 0)}.`
      }
      unsubscribeUrl={props.unsubscribeUrl}
      footer="You asked us to tell you about this item. We send each alert once."
    >
      <EmailHeading eyebrow={backInStock ? "Back in stock" : "Price drop"}>
        {backInStock
          ? "It's back, and it's yours to take"
          : "The one you had your eye on is now for less"}
      </EmailHeading>
      <EmailText>
        {backInStock
          ? "Popular sizes sell quickly, so don't wait too long."
          : "We thought you'd like to know before it sells out."}
      </EmailText>

      <Section style={{ margin: "8px 0 0" }}>
        {props.imageUrl && (
          <Link href={props.productUrl}>
            <Img
              src={props.imageUrl}
              width="520"
              alt={props.productName}
              style={{
                backgroundColor: EMAIL_COLORS.muted,
                display: "block",
                height: "auto",
                maxWidth: "100%",
                width: "100%",
              }}
            />
          </Link>
        )}
        <Text
          style={{
            color: EMAIL_COLORS.ink,
            fontFamily: EMAIL_DISPLAY,
            fontSize: 24,
            lineHeight: "30px",
            margin: "18px 0 4px",
          }}
        >
          {props.productName}
        </Text>
        <Text style={{ color: EMAIL_COLORS.soft, fontSize: 15, lineHeight: "22px", margin: 0 }}>
          {backInStock ? (
            props.size ? (
              <>
                Size <strong style={{ color: EMAIL_COLORS.ink }}>{props.size}</strong> is available
                again
              </>
            ) : (
              "Available again"
            )
          ) : (
            <>
              <strong style={{ color: EMAIL_COLORS.sale, fontSize: 17 }}>
                {formatMoney(props.newPrice ?? 0)}
              </strong>
              {props.oldPrice ? (
                <>
                  {"  "}
                  <span style={{ color: EMAIL_COLORS.subtle, textDecoration: "line-through" }}>
                    {formatMoney(props.oldPrice)}
                  </span>
                </>
              ) : null}
              {saving > 0 && (
                <span
                  style={{ color: EMAIL_COLORS.sale, fontWeight: 600 }}
                >{`  ·  ${saving}% off`}</span>
              )}
            </>
          )}
        </Text>
      </Section>
      <EmailButton href={props.productUrl}>
        {backInStock ? "Shop it now" : "Shop the new price"}
      </EmailButton>
    </EmailLayout>
  );
}
