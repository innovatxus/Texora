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
      preview={`Welcome to ${brandName}, ${firstName}. Your account is ready.`}
      footer="Didn't create this account? Reply to this email and we'll look into it."
    >
      <EmailHeading eyebrow="Welcome">It&apos;s good to have you, {firstName}</EmailHeading>
      <EmailText>
        Your {brandName} account is ready. Considered clothing from independent shops, delivered to
        your door, with everything about your orders in one place.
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
        <EmailNotice title="You're a rewards member">
          Every purchase earns points you can spend at checkout.
        </EmailNotice>
      )}
      <EmailButton href={link}>Go to your account</EmailButton>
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
      preview={`Reset your ${brandName} password. The link works for one hour.`}
    >
      <EmailHeading eyebrow="Account security">Reset your password</EmailHeading>
      <EmailText>
        We received a request to reset the password for your {brandName} account. Choose a new one
        with the button below. The link works for one hour and only once.
      </EmailText>
      <EmailButton href={link}>Choose a new password</EmailButton>
      <EmailLinkFallback href={link} />
      <EmailNotice tone="warning" title="Didn't ask for this?">
        You can ignore this email; your password won&apos;t change. We&apos;ll never ask for your
        password by email or phone.
      </EmailNotice>
    </EmailLayout>
  );
}
