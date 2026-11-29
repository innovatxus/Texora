import { BUSINESS_DOCUMENTS_DEADLINE_DAYS } from "@/config/merchant";
import type { Merchant } from "@/lib/validation/merchant";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface BusinessDocumentsNotice {
  /** The last day to send the documents. */
  deadline: Date;
  /** Whole days left, counting today; 0 once the deadline has passed. */
  daysLeft: number;
  overdue: boolean;
}

/**
 * The business documents reminder for a merchant, or null when nothing is
 * owed: the documents were received, or the account is closed.
 */
export function businessDocumentsNotice(
  merchant: Pick<Merchant, "createdAt" | "documentsReceivedAt" | "status">,
  now: Date,
): BusinessDocumentsNotice | null {
  if (merchant.documentsReceivedAt || merchant.status === "closed") return null;
  const deadline = new Date(
    merchant.createdAt.getTime() + BUSINESS_DOCUMENTS_DEADLINE_DAYS * DAY_MS,
  );
  const remaining = deadline.getTime() - now.getTime();
  if (remaining <= 0) return { deadline, daysLeft: 0, overdue: true };
  return { deadline, daysLeft: Math.ceil(remaining / DAY_MS), overdue: false };
}
