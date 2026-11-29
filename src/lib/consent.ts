import { parseConsent } from "./storage/consent-record";
import { COOKIES } from "./storage/registry";

export {
  ALL_DENIED,
  ALL_GRANTED,
  CONSENT_VERSION,
  isGranted,
  parseConsent,
  serializeConsent,
  type ConsentChoices,
  type ConsentRecord,
} from "./storage/consent-record";

/** Cookie consent: necessary is always on; every other category needs opt-in. */
export const CONSENT_COOKIE = COOKIES.consent.name;

/** Reads consent from a raw Cookie header (server side). */
export function readConsentCookie(cookieHeader: string) {
  const match = cookieHeader.split(/;\s*/).find((part) => part.startsWith(`${CONSENT_COOKIE}=`));
  return parseConsent(match?.slice(CONSENT_COOKIE.length + 1));
}

/** Window event fired after the visitor saves their choices; `detail` is the new record. */
export const CONSENT_CHANGED_EVENT = "texora:consent-changed";

/** Window event that reopens the cookie preferences. */
export const OPEN_CONSENT_EVENT = "texora:open-consent";
