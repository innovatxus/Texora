import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailLayout,
  EmailNotice,
  EmailProgress,
  EmailReasons,
  EmailText,
} from "./Layout";

const SHOP_STAGES = ["Submitted", "In review", "Live"] as const;

/** To the merchant when they submit their shop. */
export function ShopSubmittedEmail({
  brandName,
  shopName,
  link,
}: {
  brandName: string;
  shopName: string;
  link: string;
}) {
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={`We've received ${shopName}. We usually reply within 1 business day.`}
    >
      <EmailHeading eyebrow="Shop submitted">We&apos;ve received {shopName}</EmailHeading>
      <EmailText>
        Thank you for submitting your shop. Our merchant team is reviewing it now, and we usually
        reply within 1 business day.
      </EmailText>
      <EmailProgress stages={SHOP_STAGES} current={1} />
      <EmailNotice title="Keep going in the meantime">
        Add your products now; they go live as soon as your shop is approved.
      </EmailNotice>
      <EmailButton href={link}>Go to your dashboard</EmailButton>
    </EmailLayout>
  );
}

/** To the merchant team when a shop is waiting for review. */
export function ShopReviewRequestEmail({
  brandName,
  shopName,
  merchantEmail,
  link,
}: {
  brandName: string;
  shopName: string;
  merchantEmail: string;
  link: string;
}) {
  return (
    <EmailLayout
      audience="staff"
      brandName={brandName}
      preview={`${shopName} is waiting for review.`}
    >
      <EmailHeading eyebrow="Review queue">A shop is waiting for review</EmailHeading>
      <EmailText>
        A merchant has submitted their shop. Merchants expect a reply within 1 business day.
      </EmailText>
      <EmailFacts
        rows={[
          ["Shop", shopName],
          ["Merchant", merchantEmail],
        ]}
      />
      <EmailButton href={link}>Review the shop</EmailButton>
    </EmailLayout>
  );
}

type ShopDecision = "approved" | "changes_requested" | "rejected" | "suspended" | "reinstated";

/** To the merchant when a reviewer decides, or the shop is paused or reinstated. */
export function ShopDecisionEmail({
  brandName,
  shopName,
  decision,
  reasons,
  link,
}: {
  brandName: string;
  shopName: string;
  decision: ShopDecision;
  reasons: readonly string[];
  link: string;
}) {
  const copy: Record<
    ShopDecision,
    {
      eyebrow: string;
      heading: string;
      body: string;
      reasonsTitle?: string;
      tone: "success" | "warning" | "danger";
      cta: string;
    }
  > = {
    approved: {
      eyebrow: "Shop approved",
      heading: "Your shop is live",
      body: `Congratulations: ${shopName} is now live on ${brandName}. Products you publish appear in search and on your shop page.`,
      tone: "success",
      cta: "Add a product",
    },
    changes_requested: {
      eyebrow: "Changes needed",
      heading: "A few changes before your shop goes live",
      body: `We've reviewed ${shopName} and it's nearly there. Make these changes and submit it again:`,
      reasonsTitle: "What to change",
      tone: "warning",
      cta: "Make changes",
    },
    rejected: {
      eyebrow: "Review decision",
      heading: "We can't approve your shop yet",
      body: `We've reviewed ${shopName} and can't approve it as it is.`,
      reasonsTitle: "Why",
      tone: "danger",
      cta: "Go to your dashboard",
    },
    suspended: {
      eyebrow: "Shop paused",
      heading: "Your shop has been paused",
      body: `${shopName} is hidden from shoppers for now.`,
      reasonsTitle: "Reason",
      tone: "danger",
      cta: "Go to your dashboard",
    },
    reinstated: {
      eyebrow: "Shop reinstated",
      heading: "Your shop is live again",
      body: `${shopName} is visible to shoppers again. Thank you for working with us.`,
      tone: "success",
      cta: "Go to your dashboard",
    },
  };
  const c = copy[decision];
  const live = decision === "approved" || decision === "reinstated";
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={`${c.heading}: ${shopName}`}
      footer="Questions about this decision? Reply to this email and the merchant team will help."
    >
      <EmailHeading eyebrow={c.eyebrow}>{c.heading}</EmailHeading>
      <EmailText>{c.body}</EmailText>
      {live && <EmailProgress stages={SHOP_STAGES} current={2} />}
      <EmailReasons title={c.reasonsTitle ?? "Notes"} reasons={reasons} tone={c.tone} />
      <EmailButton href={link}>{c.cta}</EmailButton>
    </EmailLayout>
  );
}
