import "server-only";
import type { ReactElement } from "react";
import { Resend } from "resend";
import type { Locale } from "@/i18n/config";
import { serverEnv } from "@/lib/env/server";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { logger } from "@/lib/observability/logger";
import { brand } from "@/config/brand";
import { renderEmail } from "./render";

export interface EmailMessage {
  to: string;
  subject: string;
  template: ReactElement;
  /** Groups messages for analytics and resend tooling, e.g. "order_confirmation". */
  kind: string;
  /** Related record, e.g. the order id, so staff can resend from the back office. */
  ref?: string;
  /** The recipient's language: the template renders in it (English by default). */
  locale?: Locale;
  /**
   * Whether a failed send is kept and retried later (default yes). Off for
   * links that expire soon or have their own backup, such as sign-in links.
   */
  retry?: boolean;
  /**
   * Optional emails only (alerts, digests): the one-click unsubscribe URL,
   * sent as List-Unsubscribe headers so mail apps show their own button.
   */
  unsubscribe?: string;
}

/** Headers every email carries; optional emails add one-click unsubscribe. */
function headersFor(message: Pick<EmailMessage, "unsubscribe">): Record<string, string> {
  if (!message.unsubscribe) return {};
  return {
    "List-Unsubscribe": `<${message.unsubscribe}>, <mailto:${brand.support.email}?subject=unsubscribe>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

let resend: Resend | null = null;

/** Emails our provider refused, waiting to be sent again. */
const RETRY_COLLECTION = "emailRetry";
/** Retries stop after this long: the news in them is stale by then. */
const RETRY_FOR_MS = 3 * 86_400_000;

/**
 * Sends transactional email through Resend. Without an API key (local
 * development, or a STAGING test deployment; production requires one) mail
 * is written to the Firestore `emailOutbox` collection so it can be inspected.
 */
export async function sendEmail(
  message: EmailMessage,
): Promise<{ id: string; transport: "resend" | "outbox" }> {
  const { html, text } = await renderEmail(message.template, message.locale);

  if (serverEnv.RESEND_API_KEY) {
    resend ??= new Resend(serverEnv.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: serverEnv.EMAIL_FROM,
      to: message.to,
      replyTo: brand.support.email,
      subject: message.subject,
      html,
      text,
      headers: headersFor(message),
      tags: [{ name: "kind", value: message.kind }],
    });
    if (error || !data) {
      logger.error("email.send_failed", {
        kind: message.kind,
        ref: message.ref,
        error: error?.message,
      });
      // Kept for a later retry, so a provider outage (or a sending domain that
      // lost its DNS records) delays mail instead of losing it.
      if (message.retry !== false) {
        await getFirebaseAdmin()
          .db.collection(RETRY_COLLECTION)
          .add({
            to: message.to,
            subject: message.subject,
            kind: message.kind,
            ref: message.ref ?? null,
            html,
            text,
            headers: headersFor(message),
            attempts: 1,
            lastError: error?.message ?? "No response",
            createdAt: new Date(),
          })
          .catch((saveError: unknown) => logger.error("email.retry_save_failed", { saveError }));
      }
      throw new Error("Email could not be sent");
    }
    return { id: data.id, transport: "resend" };
  }

  const ref = await getFirebaseAdmin()
    .db.collection("emailOutbox")
    .add({
      to: message.to,
      from: serverEnv.EMAIL_FROM,
      subject: message.subject,
      kind: message.kind,
      ref: message.ref ?? null,
      html,
      text,
      createdAt: new Date(),
    });
  return { id: ref.id, transport: "outbox" };
}

/**
 * Sends the emails our provider refused earlier. Sent ones are removed;
 * ones older than three days are dropped (and logged). Runs on a schedule.
 */
export async function retryFailedEmails(
  now: Date = new Date(),
): Promise<{ sent: number; failed: number; dropped: number }> {
  const result = { sent: 0, failed: 0, dropped: 0 };
  if (!serverEnv.RESEND_API_KEY) return result;
  resend ??= new Resend(serverEnv.RESEND_API_KEY);
  const snap = await getFirebaseAdmin().db.collection(RETRY_COLLECTION).limit(100).get();
  for (const doc of snap.docs) {
    const mail = doc.data() as {
      to: string;
      subject: string;
      kind: string;
      ref: string | null;
      html: string;
      text: string;
      headers?: Record<string, string>;
      attempts: number;
      createdAt: { toDate(): Date };
    };
    if (now.getTime() - mail.createdAt.toDate().getTime() > RETRY_FOR_MS) {
      logger.error("email.retry_dropped", { kind: mail.kind, ref: mail.ref });
      await doc.ref.delete();
      result.dropped += 1;
      continue;
    }
    const { error } = await resend.emails.send({
      from: serverEnv.EMAIL_FROM,
      to: mail.to,
      replyTo: brand.support.email,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      headers: mail.headers ?? {},
      tags: [{ name: "kind", value: mail.kind }],
    });
    if (error) {
      await doc.ref.update({ attempts: mail.attempts + 1, lastError: error.message });
      result.failed += 1;
    } else {
      await doc.ref.delete();
      result.sent += 1;
    }
  }
  if (result.failed > 0) logger.error("email.retry_still_failing", result);
  return result;
}

/** How many emails are waiting to be sent again (shown to the team when not zero). */
export async function countFailedEmails(): Promise<number> {
  const snap = await getFirebaseAdmin().db.collection(RETRY_COLLECTION).count().get();
  return snap.data().count;
}
