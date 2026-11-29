"use client";

import { useEffect } from "react";
import {
  CONSENT_MODE_SETTINGS,
  CONSENT_UPDATE_WAIT_MS,
  GOOGLE_TAG_CATEGORIES,
  consentModeState,
} from "@/lib/analytics/consent-mode";
import { useConsent } from "@/lib/storage/hooks";
import { ConsentScript } from "./ConsentScript";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * `gtag`, as the root layout's inline script defines it. If that script
 * hasn't run, this does the same: define it and queue the denied defaults.
 */
function gtag(): (...args: unknown[]) => void {
  if (window.gtag) return window.gtag;
  const layer = (window.dataLayer ??= []);
  const fn: (...args: unknown[]) => void = function () {
    // Google's tags read the Arguments object itself, not an array copy.
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  };
  window.gtag = fn;
  fn("consent", "default", { ...consentModeState(null), wait_for_update: CONSENT_UPDATE_WAIT_MS });
  for (const [key, value] of Object.entries(CONSENT_MODE_SETTINGS)) fn("set", key, value);
  return fn;
}

/** Whether GTM's start event has been queued on this page already. */
const gtmStarted = () =>
  (window.dataLayer ?? []).some(
    (entry) => typeof entry === "object" && entry !== null && "gtm.start" in entry,
  );

/**
 * Google Tag Manager with Consent Mode v2. Nothing is requested from Google
 * until the visitor allows analytics or marketing; then the consent update
 * and GTM's start event are queued before its script arrives, so its tags
 * see the visitor's choice from the start. Later changes (including
 * withdrawal) are sent as updates.
 */
export function GoogleTag({ containerId }: { containerId: string }) {
  const { ready, record, granted } = useConsent();
  const allowed = ready && GOOGLE_TAG_CATEGORIES.some(granted);

  useEffect(() => {
    const started = gtmStarted();
    if (!ready || (!started && !allowed)) return;
    gtag()("consent", "update", consentModeState(record));
    if (!started) window.dataLayer?.push({ "gtm.start": Date.now(), event: "gtm.js" });
  }, [ready, record, allowed]);

  return (
    <ConsentScript
      id="google-tag-manager"
      category={GOOGLE_TAG_CATEGORIES}
      src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`}
    />
  );
}
