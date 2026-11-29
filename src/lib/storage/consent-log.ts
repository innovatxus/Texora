import "server-only";
import { brand } from "@/config/brand";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import type { ConsentChoices } from "./consent-record";

/** Proof of consent is kept two years, then removed (Firestore TTL on `expiresAt`). */
export const CONSENT_LOG_RETENTION_DAYS = 730;

export interface ConsentLogInput {
  consentId: string;
  uid: string;
  choices: ConsentChoices;
  version: number;
  gpc: boolean;
  source: "banner" | "preferences";
}

/** One consent log entry. Never holds an IP address or anything that names the visitor. */
export function consentLogEntry(input: ConsentLogInput, now: Date) {
  return {
    consentId: input.consentId,
    uid: input.uid,
    necessary: true,
    ...input.choices,
    version: input.version,
    gpc: input.gpc,
    source: input.source,
    locale: brand.locale,
    createdAt: now,
    expiresAt: new Date(now.getTime() + CONSENT_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000),
  };
}

/** Appends a decision to `consentLog` (server only; clients can't read or write it). */
export async function recordConsentDecision(input: ConsentLogInput, now = new Date()) {
  await getFirebaseAdmin().db.collection("consentLog").add(consentLogEntry(input, now));
}
