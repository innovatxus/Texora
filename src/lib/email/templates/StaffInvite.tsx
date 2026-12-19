import {
  EmailButton,
  EmailFacts,
  EmailHeading,
  EmailLayout,
  EmailLinkFallback,
  EmailNotice,
  EmailText,
} from "./Layout";
import { et } from "../locale";

/** Back office invitation with a set-password link. */
export function StaffInviteEmail({
  brandName,
  name,
  role,
  link,
}: {
  brandName: string;
  name: string;
  role: string;
  link: string;
}) {
  return (
    <EmailLayout
      audience="staff"
      brandName={brandName}
      preview={et("You've been invited to the {brandName} back office as {role}.", {
        brandName,
        role: et(role),
      })}
    >
      <EmailHeading eyebrow="Team invitation">Welcome to the team, {name}</EmailHeading>
      <EmailText>
        You&apos;ve been given access to the {brandName} back office. Set a password to sign in for
        the first time.
      </EmailText>
      <EmailFacts rows={[["Your role", role]]} />
      <EmailButton href={link}>Set your password</EmailButton>
      <EmailLinkFallback href={link} />
      <EmailNotice tone="warning" title="This link expires in one hour">
        If it does, ask your admin to send a new invitation. Don&apos;t forward this email: the link
        sets the password for your account.
      </EmailNotice>
    </EmailLayout>
  );
}
