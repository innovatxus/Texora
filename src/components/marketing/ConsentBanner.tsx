"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/feedback/Modal";
import { DetailsAccordion } from "@/components/pdp/DetailsAccordion";
import { Button, Checkbox, Link } from "@/components/primitives";
import { ALL_DENIED, ALL_GRANTED, OPEN_CONSENT_EVENT, type ConsentChoices } from "@/lib/consent";
import { pickChoices, withPrivacySignal } from "@/lib/storage/consent-record";
import { currentConsent, privacySignal } from "@/lib/storage/cookies.client";
import { useConsent } from "@/lib/storage/hooks";
import { saveConsent } from "@/lib/storage/save-consent";
import { describeLifetime } from "@/lib/storage/lifetime";
import {
  CATEGORY_INFO,
  CONSENT_CATEGORIES,
  entriesIn,
  type ThirdParty,
} from "@/lib/storage/registry";
import { useT } from "@/i18n/client";

/** Where the full cookie list lives. */
export const COOKIE_POLICY_PATH = "/help/cookies";

function EntryList({ entries }: { entries: ReturnType<typeof entriesIn> }) {
  const t = useT();
  if (entries.length === 0) {
    return <p className="text-sm text-ink-soft">{t("Nothing in this category is in use yet.")}</p>;
  }
  return (
    <ul className="flex flex-col gap-4">
      {entries.map((entry) => (
        <li key={`${entry.kind}:${entry.name}`}>
          <p className="font-mono text-xs text-ink">{entry.name}</p>
          <p className="mt-1">{t(entry.purpose)}</p>
          <p className="mt-1 text-xs text-ink-subtle">
            {entry.kind === "cookie" ? t("Cookie") : t("Stored in your browser")} · {entry.provider}{" "}
            · {describeLifetime(entry.maxAgeSeconds, t)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/**
 * Cookie consent: a banner on the first visit, and a preferences centre that
 * can be reopened from the footer at any time. Only necessary storage is used
 * until the visitor chooses; "Reject all" is exactly as easy as "Accept all",
 * nothing is pre-ticked, and turning a category off deletes what it stored.
 * A Global Privacy Control signal keeps marketing off.
 */
export function ConsentBanner({
  thirdParties = [],
}: {
  /** Connected third-party scripts, whose cookies are listed too. */
  thirdParties?: readonly ThirdParty[];
}) {
  const t = useT();
  const { ready, record } = useConsent();
  // Unknown on the server: render nothing until the client knows.
  const decided = !ready || record !== null;
  const [customising, setCustomising] = useState(false);
  const [choices, setChoices] = useState<ConsentChoices>(ALL_DENIED);
  const [gpc, setGpc] = useState(false);

  const openSettings = useCallback(() => {
    const current = currentConsent();
    setGpc(privacySignal());
    setChoices(current ? pickChoices(current) : ALL_DENIED);
    setCustomising(true);
  }, []);

  useEffect(() => {
    window.addEventListener(OPEN_CONSENT_EVENT, openSettings);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, openSettings);
  }, [openSettings]);

  const save = (next: ConsentChoices, source: "banner" | "preferences") => {
    const saved = saveConsent(next, source);
    setChoices(pickChoices(saved));
    setCustomising(false);
  };

  return (
    <>
      {!decided && (
        <section
          aria-label={t("Cookie consent")}
          className="fixed inset-x-0 bottom-0 z-40 animate-fade-in border-t border-line bg-surface shadow-overlay"
        >
          <div className="container-page flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
            <p className="max-w-3xl text-sm text-ink-soft">
              {t(
                "We use necessary cookies to run the site. With your permission we'd also use cookies to remember your settings, personalise what you see, measure how the site is used and show you relevant offers. Nothing optional is used until you choose.",
              )}{" "}
              <Link href={COOKIE_POLICY_PATH}>{t("Cookie policy")}</Link>
            </p>
            <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
              <Button
                size="sm"
                variant="tertiary"
                onClick={openSettings}
                className="col-span-2 sm:order-first"
              >
                {t("Customise")}
              </Button>
              <Button size="sm" onClick={() => save(ALL_DENIED, "banner")}>
                {t("Reject all")}
              </Button>
              <Button size="sm" onClick={() => save(ALL_GRANTED, "banner")}>
                {t("Accept all")}
              </Button>
            </div>
          </div>
        </section>
      )}

      <Modal
        open={customising}
        onOpenChange={setCustomising}
        title={t("Cookie settings")}
        description={t(
          "Choose which optional cookies we may use. You can change this at any time from “Cookie settings” in the footer.",
        )}
      >
        <div className="flex flex-col">
          {CONSENT_CATEGORIES.map((category) => {
            const necessary = category === "necessary";
            const blocked = category === "marketing" && gpc;
            const entries = entriesIn(category, thirdParties);
            return (
              <div key={category} className="pt-4">
                <Checkbox
                  label={CATEGORY_INFO[category].label}
                  hint={
                    blocked
                      ? t(
                          "{description} Off because your browser sends a Global Privacy Control signal.",
                          { description: CATEGORY_INFO[category].description },
                        )
                      : CATEGORY_INFO[category].description
                  }
                  checked={necessary || (!blocked && choices[category])}
                  disabled={necessary || blocked}
                  readOnly={necessary || blocked}
                  onChange={
                    necessary || blocked
                      ? undefined
                      : (e) => setChoices((c) => ({ ...c, [category]: e.target.checked }))
                  }
                />
                <DetailsAccordion
                  defaultOpen={[]}
                  sections={[
                    {
                      id: category,
                      title: t("What it includes ({length})", { length: entries.length }),
                      content: <EntryList entries={entries} />,
                    },
                  ]}
                />
              </div>
            );
          })}
          <p className="mt-5 text-sm text-ink-soft">
            {t("Full details are in our")}{" "}
            <Link href={COOKIE_POLICY_PATH} onClick={() => setCustomising(false)}>
              {t("cookie policy")}
            </Link>
            .
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button onClick={() => save(withPrivacySignal(choices, gpc), "preferences")}>
              {t("Save my choices")}
            </Button>
            <Button variant="secondary" onClick={() => save(ALL_DENIED, "preferences")}>
              {t("Reject all")}
            </Button>
            <Button variant="secondary" onClick={() => save(ALL_GRANTED, "preferences")}>
              {t("Accept all")}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
