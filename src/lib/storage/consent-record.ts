import { z } from "zod";
import { OPTIONAL_CATEGORIES, type ConsentCategory, type OptionalCategory } from "./registry";

/**
 * The consent record kept in `tx_consent`. Necessary storage is always on;
 * every other category is off until the visitor opts in.
 * Bump the version whenever categories change: older records are ignored, so
 * everyone is asked again.
 */
export const CONSENT_VERSION = 2;

export type ConsentChoices = Record<OptionalCategory, boolean>;

export interface ConsentRecord extends ConsentChoices {
  v: typeof CONSENT_VERSION;
  /** When the choice was made (ms since epoch). */
  timestamp: number;
  necessary: true;
  /** A random id for this device's choice, so the consent log can prove it (no personal data). */
  id: string;
}

export const ALL_GRANTED: ConsentChoices = {
  functional: true,
  personalization: true,
  analytics: true,
  marketing: true,
};
export const ALL_DENIED: ConsentChoices = {
  functional: false,
  personalization: false,
  analytics: false,
  marketing: false,
};

/** A UUID, as `crypto.randomUUID()` makes. */
export const CONSENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const recordSchema = z.object({
  v: z.literal(CONSENT_VERSION),
  timestamp: z.number().int().nonnegative(),
  necessary: z.literal(true),
  functional: z.boolean(),
  personalization: z.boolean(),
  analytics: z.boolean(),
  marketing: z.boolean(),
  id: z.string().regex(CONSENT_ID_PATTERN),
});

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Reads a consent cookie value; null if missing, malformed or from an older version. */
export function parseConsent(value: string | undefined | null): ConsentRecord | null {
  if (!value) return null;
  try {
    const parsed = recordSchema.safeParse(JSON.parse(decode(value)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** A new consent record; keeps the device's consent id when there is one. */
export function newConsentRecord(
  choices: ConsentChoices,
  { now = Date.now(), id = globalThis.crypto.randomUUID() }: { now?: number; id?: string } = {},
): ConsentRecord {
  return { v: CONSENT_VERSION, timestamp: now, necessary: true, ...pickChoices(choices), id };
}

/** The cookie value for a record, or for a set of choices (URI-encoded JSON). */
export function serializeConsent(
  choices: ConsentChoices | ConsentRecord,
  now = Date.now(),
): string {
  const record = "id" in choices ? choices : newConsentRecord(choices, { now });
  return encodeURIComponent(JSON.stringify(record));
}

/**
 * Applies a Global Privacy Control signal (Sec-GPC / navigator.globalPrivacyControl):
 * the visitor has opted out of marketing, whatever else they chose.
 */
export function withPrivacySignal<T extends ConsentChoices>(choices: T, gpc: boolean): T {
  return gpc ? { ...choices, marketing: false } : choices;
}

/** Only the category flags, whatever else the object holds. */
export function pickChoices(choices: ConsentChoices): ConsentChoices {
  return Object.fromEntries(OPTIONAL_CATEGORIES.map((c) => [c, choices[c] === true])) as Record<
    OptionalCategory,
    boolean
  >;
}

/** Whether a category may store data: necessary always; others only once granted. */
export function isGranted(record: ConsentRecord | null, category: ConsentCategory): boolean {
  if (category === "necessary") return true;
  return record?.[category] === true;
}
