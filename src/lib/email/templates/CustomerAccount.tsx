import {
  EmailButton,
  EmailHeading,
  EmailLayout,
  EmailLinkFallback,
  EmailList,
  EmailNotice,
  EmailSignoff,
  EmailText,
} from "./Layout";
import { et } from "../locale";

/** Sent after sign-up: what the account is for, and a way back to the shop. */
export function CustomerWelcomeEmail({
  brandName,
  firstName,
  rewards,
  link,
}: {
  brandName: string;
  firstName: string;
  /** Whether they joined rewards at sign-up. */
  rewards: boolean;
  link: string;
}) {
  return (
    <EmailLayout
      brandName={brandName}
      preview={et("Welcome to {brandName}, {firstName}. Your account is ready.", {
        brandName,
        firstName,
      })}
      footer="Didn't create this account? Reply to this email and we'll look into it."
    >
      <EmailHeading eyebrow={et("Welcome")}>
        {et("It's good to have you, {firstName}", { firstName: firstName })}
      </EmailHeading>
      <EmailText>
        {et(
          "Your {brandName} account is ready. Considered clothing from independent shops, delivered to your door, with everything about your orders in one place.",
          { brandName: brandName },
        )}
      </EmailText>
      <EmailList
        items={[
          "Track every order and parcel as it moves",
          "Start a free return from your order page",
          "Save addresses for a faster checkout",
          "Keep a wishlist that follows you between devices",
        ]}
      />
      {rewards && (
        <EmailNotice title={et("You're a rewards member")}>
          {et("Every purchase earns points you can spend at checkout.")}
        </EmailNotice>
      )}
      <EmailButton href={link}>{et("Go to your account")}</EmailButton>
      <EmailSignoff brandName={brandName} />
    </EmailLayout>
  );
}

/** Sent from "Forgot password": a one-hour link to choose a new password. */
export function CustomerPasswordResetEmail({
  brandName,
  link,
}: {
  brandName: string;
  link: string;
}) {
  return (
    <EmailLayout
      brandName={brandName}
      preview={et("Reset your {brandName} password. The link works for one hour.", { brandName })}
    >
      <EmailHeading eyebrow={et("Account security")}>{et("Reset your password")}</EmailHeading>
      <EmailText>
        {et(
          "We received a request to reset the password for your {brandName} account. Choose a new one with the button below. The link works for one hour and only once.",
          { brandName: brandName },
        )}
      </EmailText>
      <EmailButton href={link}>{et("Choose a new password")}</EmailButton>
      <EmailLinkFallback href={link} />
      <EmailNotice tone="warning" title={et("Didn't ask for this?")}>
        {et(
          "You can ignore this email; your password won't change. We'll never ask for your password by email or phone.",
        )}
      </EmailNotice>
    </EmailLayout>
  );
}
