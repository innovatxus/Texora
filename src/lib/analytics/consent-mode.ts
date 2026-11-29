import type { ConsentRecord } from "@/lib/storage/consent-record";
import type { OptionalCategory } from "@/lib/storage/registry";

/**
 * Google Consent Mode v2: what Google's tags may do, derived from the
 * visitor's choices. Everything starts denied; necessary (security) storage
 * is always granted. Marketing covers all three ads signals, as v2 requires.
 */
export type ConsentModeSignal =
  | "ad_storage"
  | "ad_user_data"
  | "ad_personalization"
  | "analytics_storage"
  | "functionality_storage"
  | "personalization_storage"
  | "security_storage";

export type ConsentModeState = Record<ConsentModeSignal, "granted" | "denied">;

const SIGNAL_CATEGORY: Record<Exclude<ConsentModeSignal, "security_storage">, OptionalCategory> = {
  ad_storage: "marketing",
  ad_user_data: "marketing",
  ad_personalization: "marketing",
  analytics_storage: "analytics",
  functionality_storage: "functional",
  personalization_storage: "personalization",
};

/** The Consent Mode state for a consent record (null: nothing chosen yet, all denied). */
export function consentModeState(record: ConsentRecord | null): ConsentModeState {
  const state = { security_storage: "granted" } as ConsentModeState;
  for (const [signal, category] of Object.entries(SIGNAL_CATEGORY) as Array<
    [Exclude<ConsentModeSignal, "security_storage">, OptionalCategory]
  >) {
    state[signal] = record?.[category] ? "granted" : "denied";
  }
  return state;
}

/** Categories that let Google Tag Manager load at all; its tags then follow Consent Mode. */
export const GOOGLE_TAG_CATEGORIES = [
  "analytics",
  "marketing",
] as const satisfies readonly OptionalCategory[];

/** How long tags wait for a consent update after the default (Google's recommended 500 ms). */
export const CONSENT_UPDATE_WAIT_MS = 500;

/** Settings sent with the defaults: redact ad identifiers while ads are denied; no ids in links. */
export const CONSENT_MODE_SETTINGS = { ads_data_redaction: true, url_passthrough: false } as const;

/**
 * The inline script that runs before anything else on the page: defines
 * `gtag` and queues the all-denied defaults on `dataLayer`. It makes no
 * request; it only means any Google tag that loads later starts denied.
 */
export function consentDefaultsScript(): string {
  const defaults = { ...consentModeState(null), wait_for_update: CONSENT_UPDATE_WAIT_MS };
  const settings = Object.entries(CONSENT_MODE_SETTINGS)
    .map(([key, value]) => `g("set",${JSON.stringify(key)},${JSON.stringify(value)});`)
    .join("");
  return (
    "(function(){window.dataLayer=window.dataLayer||[];" +
    "window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};" +
    `var g=window.gtag;g("consent","default",${JSON.stringify(defaults)});${settings}})();`
  );
}
