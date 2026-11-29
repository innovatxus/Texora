import "server-only";
import type { Session } from "@/lib/auth/session";
import { CONSENT_ID_PATTERN } from "@/lib/storage/consent-record";
import { readServerCookie } from "@/lib/storage/cookies.server";
import { clearHistory, type HistoryOwner } from "./service";

export const signedIn = (session: Session | null): session is Session =>
  session !== null && session.role !== "guest";

/** The anonymous visitor id the proxy set, when it's a real one. */
export async function visitorId(): Promise<string | null> {
  const value = await readServerCookie("visitorId");
  return value && CONSENT_ID_PATTERN.test(value) ? value : null;
}

/** Whose history this request can see or change: the account and/or the visitor id. */
export async function historyOwners(session: Session | null): Promise<HistoryOwner[]> {
  const vid = await visitorId();
  return [
    ...(signedIn(session) ? [{ kind: "account" as const, uid: session.uid }] : []),
    ...(vid ? [{ kind: "visitor" as const, vid }] : []),
  ];
}

/**
 * Personalisation consent withdrawn: everything recorded for it goes, for the
 * visitor id and (when signed in) the account. Run before the visitor id
 * cookie itself is removed.
 */
export async function deleteHistoryOnWithdrawal(session: Session | null): Promise<void> {
  const owners = await historyOwners(session);
  await Promise.all(owners.map((owner) => clearHistory(owner)));
}
