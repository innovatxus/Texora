"use client";

import { OPEN_CONSENT_EVENT } from "@/lib/consent";
import { useT } from "@/i18n/client";

/** Footer button that reopens the cookie preferences. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
      className={className}
    >
      {t("Cookie settings")}
    </button>
  );
}
