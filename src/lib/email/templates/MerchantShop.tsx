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
import { et } from "../locale";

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
      preview={et("We've received {shopName}. We usually reply within 1 business day.", {
        shopName,
      })}
    >
      <EmailHeading eyebrow={et("Shop submitted")}>
        {et("We've received {shopName}", { shopName: shopName })}
      </EmailHeading>
      <EmailText>
        {et(
          "Thank you for submitting your shop. Our merchant team is reviewing it now, and we usually reply within 1 business day.",
        )}
      </EmailText>
      <EmailProgress stages={SHOP_STAGES} current={1} />
      <EmailNotice title={et("Keep going in the meantime")}>
        {et("Add your products now; they go live as soon as your shop is approved.")}
      </EmailNotice>
      <EmailButton href={link}>{et("Go to your dashboard")}</EmailButton>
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
      preview={et("{shopName} is waiting for review.", { shopName })}
    >
      <EmailHeading eyebrow={et("Review queue")}>{et("A shop is waiting for review")}</EmailHeading>
      <EmailText>
        {et("A merchant has submitted their shop. Merchants expect a reply within 1 business day.")}
      </EmailText>
      <EmailFacts
        rows={[
          ["Shop", shopName],
          ["Merchant", merchantEmail],
        ]}
      />
      <EmailButton href={link}>{et("Review the shop")}</EmailButton>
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
      eyebrow: et("Shop approved"),
      heading: et("Your shop is live"),
      body: et(
        "Congratulations: {shopName} is now live on {brandName}. Products you publish appear in search and on your shop page.",
        { shopName: shopName, brandName: brandName },
      ),
      tone: "success",
      cta: et("Add a product"),
    },
    changes_requested: {
      eyebrow: et("Changes needed"),
      heading: et("A few changes before your shop goes live"),
      body: et(
        "We've reviewed {shopName} and it's nearly there. Make these changes and submit it again:",
        { shopName: shopName },
      ),
      reasonsTitle: "What to change",
      tone: "warning",
      cta: et("Make changes"),
    },
    rejected: {
      eyebrow: et("Review decision"),
      heading: et("We can't approve your shop yet"),
      body: et("We've reviewed {shopName} and can't approve it as it is.", { shopName: shopName }),
      reasonsTitle: "Why",
      tone: "danger",
      cta: et("Go to your dashboard"),
    },
    suspended: {
      eyebrow: et("Shop paused"),
      heading: et("Your shop has been paused"),
      body: et("{shopName} is hidden from shoppers for now.", { shopName: shopName }),
      reasonsTitle: "Reason",
      tone: "danger",
      cta: et("Go to your dashboard"),
    },
    reinstated: {
      eyebrow: et("Shop reinstated"),
      heading: et("Your shop is live again"),
      body: et("{shopName} is visible to shoppers again. Thank you for working with us.", {
        shopName: shopName,
      }),
      tone: "success",
      cta: et("Go to your dashboard"),
    },
  };
  const c = copy[decision];
  const live = decision === "approved" || decision === "reinstated";
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={et("{heading}: {shopName}", { heading: c.heading, shopName })}
      footer="Questions about this decision? Reply to this email and the merchant team will help."
    >
      <EmailHeading eyebrow={c.eyebrow}>{c.heading}</EmailHeading>
      <EmailText>{c.body}</EmailText>
      {live && <EmailProgress stages={SHOP_STAGES} current={2} />}
      <EmailReasons title={c.reasonsTitle ?? et("Notes")} reasons={reasons} tone={c.tone} />
      <EmailButton href={link}>{c.cta}</EmailButton>
    </EmailLayout>
  );
}
