"use client";

import { useEffect, useState } from "react";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Modal } from "@/components/feedback/Modal";
import { OPEN_CONSENT_EVENT, parseConsent } from "@/lib/consent";
import { useClientCookie } from "@/lib/storage/hooks";
import { signupSeenItem } from "@/lib/storage/items";
import { NewsletterForm } from "./NewsletterForm";
import { usePathname, useT } from "@/i18n/client";

const FREQUENCY_DAYS = 14;
const DELAY_MS = 20_000;
const SCROLL_DEPTH = 0.5;
/** Never interrupt purchase, sign-in or account flows. */
const SUPPRESSED = ["/checkout", "/bag", "/auth", "/account", "/admin", "/styleguide"];

/** Remembered with functional consent; otherwise for this page view only. */
function recentlySeen(): boolean {
  const seen = signupSeenItem.read() ?? 0;
  return Date.now() - seen < FREQUENCY_DAYS * 24 * 60 * 60 * 1000;
}

const markSeen = () => signupSeenItem.write(Date.now());

/** Delayed email signup: after 20s or half-page scroll, once per 14 days, after consent. */
export function SignupModal() {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // The modal waits until the visitor has answered the cookie banner.
  const consentDecided = parseConsent(useClientCookie("consent")) !== null;

  const suppressed = SUPPRESSED.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (suppressed || !consentDecided || recentlySeen()) return;
    let shown = false;
    const show = () => {
      // Never stack on another dialog (e.g. the merchant offer); try again on a later scroll.
      if (shown || document.querySelector('[role="dialog"]')) return;
      shown = true;
      markSeen();
      setOpen(true);
    };
    const timer = window.setTimeout(show, DELAY_MS);
    const onScroll = () => {
      const depth = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
      if (depth >= SCROLL_DEPTH) show();
    };
    // Someone managing their cookie settings isn't asked to sign up on this page.
    const standDown = () => {
      shown = true;
      setOpen(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(OPEN_CONSENT_EVENT, standDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(OPEN_CONSENT_EVENT, standDown);
    };
  }, [suppressed, consentDecided]);

  return (
    <Modal
      open={open && !suppressed}
      onOpenChange={setOpen}
      title={t("15% off your first order")}
      description={t("Join our list for new arrivals, early sale access and a welcome code.")}
      aside={
        <span className="relative block h-full min-h-80">
          <ProductImage
            src="/media/stock/womenSweaters-tile.jpg"
            alt={t("A woman in an oatmeal cable-knit cardigan and olive ribbed skirt")}
            fill
            sizes="384px"
          />
        </span>
      }
    >
      <NewsletterForm
        source="modal"
        onSubscribed={() => window.setTimeout(() => setOpen(false), 2500)}
      />
    </Modal>
  );
}
