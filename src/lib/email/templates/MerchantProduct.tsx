import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailLayout,
  EmailNotice,
  EmailReasons,
  EmailText,
} from "./Layout";
import { et } from "../locale";

/** To the merchant team when a product is waiting for review. */
export function ProductReviewRequestEmail({
  brandName,
  productName,
  shopName,
  link,
}: {
  brandName: string;
  productName: string;
  shopName: string;
  link: string;
}) {
  return (
    <EmailLayout
      audience="staff"
      brandName={brandName}
      preview={et("{productName} from {shopName} is waiting for review.", {
        productName,
        shopName,
      })}
    >
      <EmailHeading eyebrow={et("Review queue")}>
        {et("A product is waiting for review")}
      </EmailHeading>
      <EmailText>{et("A merchant has submitted a product to go live.")}</EmailText>
      <EmailFacts
        rows={[
          ["Product", productName],
          ["Shop", shopName],
        ]}
      />
      <EmailButton href={link}>{et("Review the product")}</EmailButton>
    </EmailLayout>
  );
}

/** To the merchant when a product is approved or needs changes. */
export function ProductDecisionEmail({
  brandName,
  productName,
  decision,
  reasons,
  link,
}: {
  brandName: string;
  productName: string;
  decision: "approved" | "changes_requested";
  reasons: readonly string[];
  link: string;
}) {
  const approved = decision === "approved";
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={
        approved
          ? et("{productName} is approved and live.", { productName })
          : et("Changes needed for {productName}.", { productName })
      }
      footer="Questions about this review? Reply to this email and the merchant team will help."
    >
      <EmailHeading eyebrow={approved ? et("Product approved") : et("Changes needed")}>
        {approved
          ? et("{productName} is live", { productName: productName })
          : et("A few changes to {productName}", { productName: productName })}
      </EmailHeading>
      {approved ? (
        <>
          <EmailText>
            {et(
              "Your product passed review and is live on {brandName}, or will be at the time you scheduled.",
              { brandName },
            )}
          </EmailText>
          <EmailNotice tone="success">
            {et("Once it's live, shoppers find it in search and on your shop page.")}
          </EmailNotice>
        </>
      ) : (
        <>
          <EmailText>
            {et(
              "We reviewed your product and it's nearly ready. Make these changes and submit it again:",
            )}
          </EmailText>
          <EmailReasons title={et("What to change")} reasons={reasons} />
        </>
      )}
      {approved && reasons.length > 0 && (
        <EmailReasons title={et("Notes")} reasons={reasons} tone="info" />
      )}
      <EmailButton href={link}>
        {approved ? et("View your products") : et("Make changes")}
      </EmailButton>
    </EmailLayout>
  );
}
