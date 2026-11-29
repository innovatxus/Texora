import { CONSENT_CHANGED_EVENT } from "@/lib/consent";
import { recordConsentAction } from "./consent-actions";
import {
  newConsentRecord,
  pickChoices,
  withPrivacySignal,
  type ConsentChoices,
  type ConsentRecord,
} from "./consent-record";
import {
  currentConsent,
  deleteThirdPartyCookies,
  privacySignal,
  writeClientCookie,
} from "./cookies.client";
import { clearCategory } from "./local";
import { OPTIONAL_CATEGORIES } from "./registry";

/**
 * Browser-only: saves the visitor's choices. A Global Privacy Control signal
 * keeps marketing off. Everything stored for a category that is now off is
 * deleted straight away, listeners (analytics, stores) are told, and the
 * decision is added to the consent log.
 */
export function saveConsent(
  choices: ConsentChoices,
  source: "banner" | "preferences",
): ConsentRecord {
  const gpc = privacySignal();
  // The same device keeps its consent id, so the log shows one history.
  const previousId = currentConsent()?.id;
  const record = newConsentRecord(
    withPrivacySignal(pickChoices(choices), gpc),
    previousId ? { id: previousId } : {},
  );
  writeClientCookie("consent", JSON.stringify(record));
  for (const category of OPTIONAL_CATEGORIES) {
    if (record[category]) continue;
    clearCategory(category);
    deleteThirdPartyCookies(category);
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: record }));
  void recordConsentAction({
    consentId: record.id,
    version: record.v,
    ...pickChoices(record),
    gpc,
    source,
  }).catch(() => {
    // The choice is saved in the browser either way; the log is best effort.
  });
  return record;
}
