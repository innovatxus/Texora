import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailLayout,
  EmailNotice,
  EmailReasons,
  EmailText,
} from "./Layout";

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
      preview={`${productName} from ${shopName} is waiting for review.`}
    >
      <EmailHeading eyebrow="Review queue">A product is waiting for review</EmailHeading>
      <EmailText>A merchant has submitted a product to go live.</EmailText>
      <EmailFacts
        rows={[
          ["Product", productName],
          ["Shop", shopName],
        ]}
      />
      <EmailButton href={link}>Review the product</EmailButton>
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
        approved ? `${productName} is approved and live.` : `Changes needed for ${productName}.`
      }
      footer="Questions about this review? Reply to this email and the merchant team will help."
    >
      <EmailHeading eyebrow={approved ? "Product approved" : "Changes needed"}>
        {approved ? `${productName} is live` : `A few changes to ${productName}`}
      </EmailHeading>
      {approved ? (
        <>
          <EmailText>
            Your product passed review and is live on {brandName}, or will be at the time you
            scheduled.
          </EmailText>
          <EmailNotice tone="success">
            Once it&apos;s live, shoppers find it in search and on your shop page.
          </EmailNotice>
        </>
      ) : (
        <>
          <EmailText>
            We reviewed your product and it&apos;s nearly ready. Make these changes and submit it
            again:
          </EmailText>
          <EmailReasons title="What to change" reasons={reasons} />
        </>
      )}
      {approved && reasons.length > 0 && (
        <EmailReasons title="Notes" reasons={reasons} tone="info" />
      )}
      <EmailButton href={link}>{approved ? "View your products" : "Make changes"}</EmailButton>
    </EmailLayout>
  );
}
