import {
  EmailButton,
  EmailHeading,
  EmailLayout,
  EmailLinkFallback,
  EmailNotice,
  EmailGreeting,
  EmailSteps,
  EmailSubheading,
  EmailText,
} from "./Layout";
import { et } from "../locale";

/** Sent at registration and on resend: verify the merchant's email address. */
export function MerchantVerifyEmail({
  brandName,
  firstName,
  link,
}: {
  brandName: string;
  /** Greets them by name; "Welcome," without one. Never the username. */
  firstName?: string;
  link: string;
}) {
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={et("One click to confirm your email, then set up your {brandName} shop.", {
        brandName,
      })}
      footer="Didn't create a merchant account? You can ignore this email."
    >
      <EmailHeading eyebrow="Welcome to the marketplace">Verify your email</EmailHeading>
      <EmailGreeting name={firstName} />
      <EmailText>
        {et(
          "Thanks for registering as a {brandName} merchant. Confirm this is your email address so you can submit your shop for review and publish products.",
          { brandName: brandName },
        )}
      </EmailText>
      <EmailButton href={link}>Verify my email</EmailButton>
      <EmailLinkFallback href={link} />
      <EmailSubheading>What happens next</EmailSubheading>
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
      preview={et("Reset your {brandName} merchant password. The link works for one hour.", {
        brandName,
      })}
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
