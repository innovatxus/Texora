"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Modal } from "@/components/feedback/Modal";
import { ButtonLink, Link } from "@/components/primitives";
import { brand } from "@/config/brand";
import { EARLY_REGISTRATION_OFFER } from "@/config/merchant";
import { useCookie } from "@/lib/browser/hooks";
import { CONSENT_COOKIE, parseConsent } from "@/lib/consent";
import { formatMoney } from "@/lib/format/money";

/** Remembered for the browser session, so the offer shows once per visit. */
export const PROMO_SEEN_KEY = "texora-merchant-promo-seen";
const REGISTER = "/merchant/register";
export const OFFER_TERMS = "/help/merchants/early-registration-offer";
/** Never interrupt purchase, sign-in or account flows. */
const SUPPRESSED = ["/checkout", "/bag", "/auth", "/account", "/styleguide"];

function seenThisVisit(): boolean {
  try {
    return window.sessionStorage.getItem(PROMO_SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    window.sessionStorage.setItem(PROMO_SEEN_KEY, String(Date.now()));
  } catch {
    // Without storage the offer simply shows again on the next page load.
  }
}

/**
 * Early-registration offer for prospective merchants (most visitors right
 * now): opens once per visit on whichever storefront page they land, after the
 * cookie choice and outside purchase, sign-in and account flows. "Register
 * now" and closing it (✕, Escape or the backdrop) both go to registration;
 * the terms link just closes it. Rendered only while places remain.
 */
export function EarlyRegistrationPromo() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Wait until the visitor has answered the cookie banner, so the two never overlap.
  const consentDecided = parseConsent(useCookie(CONSENT_COOKIE)) !== null;
  const suppressed = SUPPRESSED.some((prefix) => pathname.startsWith(prefix));
  const reward = formatMoney(EARLY_REGISTRATION_OFFER.maxReward);
  const { spots } = EARLY_REGISTRATION_OFFER;

  useEffect(() => {
    if (suppressed || !consentDecided || seenThisVisit()) return;
    markSeen();
    // Opened after mount: the storage check only exists in the browser.
    const frame = window.requestAnimationFrame(() => setOpen(true));
    return () => window.cancelAnimationFrame(frame);
  }, [suppressed, consentDecided]);

  useEffect(() => {
    if (open) router.prefetch(REGISTER);
  }, [open, router]);

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) router.push(REGISTER);
      }}
      title={`Register early, earn up to ${reward}`}
      description={`The first ${spots} merchant shops approved on ${brand.name} earn up to ${reward} in credit for future ${brand.name} services.`}
    >
      <div className="flex flex-col gap-4">
        <ButtonLink href={REGISTER} size="lg" fullWidth>
          Register now
        </ButtonLink>
        <p className="text-sm text-ink-subtle">
          Limited to the first {spots} approved shops.{" "}
          {/* Reading the terms only closes the offer; it stays on this visit's page. */}
          <Link href={OFFER_TERMS} onClick={() => setOpen(false)}>
            Offer terms
          </Link>
        </p>
      </div>
    </Modal>
  );
}
