import { MERCHANT_TEAM_EMAIL } from "@/config/merchant";
import { formatDate } from "@/lib/format/date";
import type { BusinessDocumentsNotice } from "@/lib/merchant/business-documents";

/**
 * Reminds the merchant to send their company registration (LLC) documents and
 * tax registration number, with the deadline and what happens after it.
 */
export function BusinessDocumentsBar({
  notice,
  username,
}: {
  notice: BusinessDocumentsNotice;
  username: string;
}) {
  const subject = encodeURIComponent(`Business documents for @${username}`);
  const email = (
    <a
      href={`mailto:${MERCHANT_TEAM_EMAIL}?subject=${subject}`}
      className="font-medium underline underline-offset-4"
    >
      {MERCHANT_TEAM_EMAIL}
    </a>
  );
  const deadline = <strong>{formatDate(notice.deadline)}</strong>;
  const days = `${notice.daysLeft} ${notice.daysLeft === 1 ? "day" : "days"} left`;

  return (
    <div
      role="region"
      aria-label="Business verification"
      className={`border-b bg-surface px-4 py-3 text-sm sm:px-6 ${
        notice.overdue ? "border-sale/40" : "border-warning/40"
      }`}
    >
      {notice.overdue ? (
        <p>
          <strong className="text-sale">Business verification overdue.</strong> The deadline of{" "}
          {deadline} has passed. Your account may be placed on hold, and payouts of your sales
          proceeds are paused until we receive your company registration (LLC) documents and tax
          registration number. Please send them to {email} as soon as possible.
        </p>
      ) : (
        <p>
          <strong>Business verification required.</strong> Please send your company registration
          (LLC) documents and tax registration number to {email} by {deadline} ({days}). If we
          haven&apos;t received them by then, your account will be placed on hold and payouts of
          your sales proceeds will be paused until verification is complete.
        </p>
      )}
    </div>
  );
}
