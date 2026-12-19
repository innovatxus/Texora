import "server-only";
import { createElement } from "react";
import { brand } from "@/config/brand";
import { localizePath, type Locale } from "@/i18n/config";
import { DATE_TIME } from "@/i18n/translate";
import { clientEnv } from "@/lib/env/client";
import { logger } from "@/lib/observability/logger";
import { emailTranslator } from "./locale";
import { sendEmail } from "./send";
import { EmailChangedEmail, PasswordChangedEmail } from "./templates/AccountSecurity";

const when = (locale: Locale, at: Date) =>
  emailTranslator(locale).date(at, { ...DATE_TIME, year: "numeric", timeZoneName: "short" });

/**
 * Security notices. A failure is logged and never undoes the change itself:
 * the password or email is already updated by the time these are sent.
 */
export async function sendPasswordChangedEmail(input: {
  to: string;
  firstName?: string;
  audience: "customer" | "merchant";
  locale: Locale;
  at?: Date;
}): Promise<void> {
  const { to, firstName, audience, locale, at = new Date() } = input;
  const resetPath = audience === "merchant" ? "/merchant/forgot-password" : "/auth/forgot-password";
  try {
    await sendEmail({
      to,
      locale,
      kind: `${audience}_password_changed`,
      subject: emailTranslator(locale)("Your {brand} password was changed", { brand: brand.name }),
      template: createElement(PasswordChangedEmail, {
        brandName: brand.name,
        firstName,
        audience,
        changedAt: when(locale, at),
        resetUrl: new URL(
          localizePath(resetPath, locale),
          clientEnv.NEXT_PUBLIC_SITE_URL,
        ).toString(),
      }),
    });
  } catch (error) {
    logger.error("email.password_changed_failed", { audience, error });
  }
}

/** Tells the previous address that a merchant's sign-in email changed. */
export async function sendEmailChangedEmail(input: {
  previousEmail: string;
  newEmail: string;
  firstName?: string;
  locale: Locale;
  at?: Date;
}): Promise<void> {
  const { previousEmail, newEmail, firstName, locale, at = new Date() } = input;
  try {
    await sendEmail({
      to: previousEmail,
      locale,
      kind: "merchant_email_changed",
      subject: emailTranslator(locale)("Your {brand} sign-in email was changed", {
        brand: brand.name,
      }),
      template: createElement(EmailChangedEmail, {
        brandName: brand.name,
        firstName,
        newEmail,
        changedAt: when(locale, at),
      }),
    });
  } catch (error) {
    logger.error("email.email_changed_failed", { error });
  }
}
