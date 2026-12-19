import {
  EmailButton,
  EmailHeading,
  EmailLayout,
  EmailProductFeature,
  EmailStrike,
  EmailStrong,
  EmailText,
} from "./Layout";
import { et } from "../locale";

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
          ? props.size
            ? et("{productName} in size {size} is back in stock.", {
                productName: props.productName,
                size: props.size,
              })
            : et("{productName} is back in stock.", { productName: props.productName })
          : et("{productName} is now {price}.", {
              productName: props.productName,
              price: et.money(props.newPrice ?? 0),
            })
      }
      unsubscribeUrl={props.unsubscribeUrl}
      footer="You asked us to tell you about this item. We send each alert once."
    >
      <EmailHeading eyebrow={backInStock ? et("Back in stock") : et("Price drop")}>
        {backInStock
          ? et("It's back, and it's yours to take")
          : et("The one you had your eye on is now for less")}
      </EmailHeading>
      <EmailText>
        {backInStock
          ? et("Popular sizes sell quickly, so don't wait too long.")
          : et("We thought you'd like to know before it sells out.")}
      </EmailText>

      <EmailProductFeature
        href={props.productUrl}
        imageUrl={props.imageUrl}
        name={props.productName}
      >
        {backInStock ? (
          props.size ? (
            <>
              {et("Size")} <EmailStrong>{props.size}</EmailStrong> {et("is available again")}
            </>
          ) : (
            et("Available again")
          )
        ) : (
          <>
            <EmailStrong tone="sale">{et.money(props.newPrice ?? 0)}</EmailStrong>
            {props.oldPrice ? (
              <>
                {"  "}
                <EmailStrike>{et.money(props.oldPrice)}</EmailStrike>
              </>
            ) : null}
            {saving > 0 && (
              <EmailStrong tone="sale">{et("  ·  {saving}% off", { saving: saving })}</EmailStrong>
            )}
          </>
        )}
      </EmailProductFeature>
      <EmailButton href={props.productUrl}>
        {backInStock ? et("Shop it now") : et("Shop the new price")}
      </EmailButton>
    </EmailLayout>
  );
}
