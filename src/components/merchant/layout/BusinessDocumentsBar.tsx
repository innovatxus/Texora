import { MERCHANT_TEAM_EMAIL } from "@/config/merchant";
import type { BusinessDocumentsNotice } from "@/lib/merchant/business-documents";
import { getT } from "@/i18n/server";
import { rich } from "@/i18n/rich";

/**
 * Reminds the merchant to send their company registration (LLC) documents and
 * tax registration number, with the deadline and what happens after it.
 */
export async function BusinessDocumentsBar({
  notice,
  username,
}: {
  notice: BusinessDocumentsNotice;
  username: string;
}) {
  const t = await getT();
  const subject = encodeURIComponent(`Business documents for @${username}`);
  const email = (
    <a
      href={`mailto:${MERCHANT_TEAM_EMAIL}?subject=${subject}`}
      className="font-medium underline underline-offset-4"
    >
      {MERCHANT_TEAM_EMAIL}
    </a>
  );
  const deadline = <strong>{t.date(notice.deadline)}</strong>;
  const days = t.plural(notice.daysLeft, "{count} day left", "{count} days left");

  return (
    <div
      role="region"
      aria-label={t("Business verification")}
      className={`border-b bg-surface px-4 py-3 text-sm sm:px-6 ${
        notice.overdue ? "border-sale/40" : "border-warning/40"
      }`}
    >
      {notice.overdue ? (
        <p>
          <strong className="text-sale">{t("Business verification overdue.")}</strong>{" "}
          {rich(
            t(
              "The deadline of {deadline} has passed. Your account may be placed on hold, and payouts of your sales proceeds are paused until we receive your company registration (LLC) documents and tax registration number. Please send them to {email} as soon as possible.",
            ),
            { deadline, email },
          )}
        </p>
      ) : (
        <p>
          <strong>{t("Business verification required.")}</strong>{" "}
          {rich(
            t(
              "Please send your company registration (LLC) documents and tax registration number to {email} by {deadline} ({days}). If we haven't received them by then, your account will be placed on hold and payouts of your sales proceeds will be paused until verification is complete.",
            ),
            { email, deadline, days },
          )}
        </p>
      )}
    </div>
  );
}
