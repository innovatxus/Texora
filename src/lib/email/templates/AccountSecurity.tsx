import {
  EmailButton,
  EmailFacts,
  EmailGreeting,
  EmailHeading,
  EmailLayout,
  EmailNotice,
  EmailText,
  type EmailAudience,
} from "./Layout";
import { et } from "../locale";

/**
 * Sent after a password change (merchants and shoppers). Other devices were
 * signed out; if it wasn't them, the button leads to "Forgot password".
 */
export function PasswordChangedEmail({
  brandName,
  firstName,
  audience,
  changedAt,
  resetUrl,
}: {
  brandName: string;
  firstName?: string;
  audience: Extract<EmailAudience, "customer" | "merchant">;
  /** Formatted date and time of the change. */
  changedAt: string;
  /** The "Forgot password" page for this kind of account. */
  resetUrl: string;
}) {
  return (
    <EmailLayout
      audience={audience}
      brandName={brandName}
      preview={et("The password for your {brandName} account was changed.", { brandName })}
      footer="We send this email for every password change. It can't be turned off."
    >
      <EmailHeading eyebrow="Account security">Your password was changed</EmailHeading>
      <EmailGreeting name={firstName} />
      <EmailText>
        {et(
          "The password for your {brandName} account was just changed, and every other device was signed out.",
          { brandName },
        )}
      </EmailText>
      <EmailFacts rows={[["Changed on", changedAt]]} />
      <EmailNotice tone="security" title="Wasn't you?">
        {
          'Choose a new password now with "Forgot password", then reply to this email so we can check your account.'
        }
      </EmailNotice>
      <EmailButton href={resetUrl}>Reset my password</EmailButton>
    </EmailLayout>
  );
}

/**
 * Sent to a merchant's previous address when the sign-in email changes; the
 * new address gets the verification email.
 */
export function EmailChangedEmail({
  brandName,
  firstName,
  newEmail,
  changedAt,
}: {
  brandName: string;
  firstName?: string;
  newEmail: string;
  changedAt: string;
}) {
  return (
    <EmailLayout
      audience="merchant"
      brandName={brandName}
      preview={et("The sign-in email for your {brandName} merchant account was changed.", {
        brandName,
      })}
      footer="We send this to your previous address for every email change."
    >
      <EmailHeading eyebrow="Account security">Your sign-in email was changed</EmailHeading>
      <EmailGreeting name={firstName} />
      <EmailText>
        {et(
          "Your {brandName} merchant account now signs in with a new email address. From now on we'll send everything there, starting with a link to verify it.",
          { brandName },
        )}
      </EmailText>
      <EmailFacts
        rows={[
          ["New email", newEmail],
          ["Changed on", changedAt],
        ]}
      />
      <EmailNotice tone="security" title="Wasn't you?">
        {"Reply to this email straight away. We'll lock the account and help you get it back."}
      </EmailNotice>
    </EmailLayout>
  );
}
