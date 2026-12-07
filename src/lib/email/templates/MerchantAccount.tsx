import {
  EmailButton,
  EmailHeading,
  EmailLayout,
  EmailLinkFallback,
  EmailNotice,
  EmailSteps,
  EmailText,
} from "./Layout";
import { et } from "../locale";

/** Sent at registration and on resend: verify the merchant's email address. */
export function MerchantVerifyEmail({
  brandName,
  username,
  link,
}: {
  brandName: string;
  username: string;
  link: string;
}) {
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={`Verify your email to open your ${brandName} shop.`}
      footer="Didn't create a merchant account? You can ignore this email."
    >
      <EmailHeading eyebrow={et("Welcome to the marketplace")}>
        {et("Verify your email, {username}", { username: username })}
      </EmailHeading>
      <EmailText>
        {et(
          "Thanks for registering as a {brandName} merchant. Confirm this is your email address so you can submit your shop for review and publish products.",
          { brandName: brandName },
        )}
      </EmailText>
      <EmailButton href={link}>{et("Verify my email")}</EmailButton>
      <EmailLinkFallback href={link} />
      <EmailSteps
        steps={[
          { title: "Verify your email", body: "One click, with the button above." },
          {
            title: "Set up your shop",
            body: "Your name, logo, policies and where you ship from. You can start before verifying.",
          },
          {
            title: "Submit for review",
            body: "We usually reply within 1 business day, then your shop goes live.",
          },
        ]}
      />
    </EmailLayout>
  );
}

/** Sent from "Forgot password": a one-hour link to choose a new password. */
export function MerchantPasswordResetEmail({
  brandName,
  link,
}: {
  brandName: string;
  link: string;
}) {
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={`Reset your ${brandName} merchant password. The link works for one hour.`}
    >
      <EmailHeading eyebrow={et("Account security")}>{et("Reset your password")}</EmailHeading>
      <EmailText>
        {et(
          "We received a request to reset the password for your {brandName} merchant account. The link works for one hour and only once.",
          { brandName: brandName },
        )}
      </EmailText>
      <EmailButton href={link}>{et("Choose a new password")}</EmailButton>
      <EmailLinkFallback href={link} />
      <EmailNotice tone="warning" title={et("Didn't ask for this?")}>
        {et(
          "You can ignore this email; your password won't change. If you keep getting these, reply and let us know.",
        )}
      </EmailNotice>
    </EmailLayout>
  );
}
