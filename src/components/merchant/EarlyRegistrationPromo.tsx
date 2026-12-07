"use client";

import { useEffect, useState } from "react";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Modal } from "@/components/feedback/Modal";
import { ButtonLink, Link } from "@/components/primitives";
import { brand } from "@/config/brand";
import { EARLY_REGISTRATION_OFFER } from "@/config/merchant";
import { parseConsent } from "@/lib/consent";
import { useClientCookie } from "@/lib/storage/hooks";
import { merchantPromoSeenItem } from "@/lib/storage/items";
import { usePathname, useRouter, useT } from "@/i18n/client";
import type { Translator } from "@/i18n/translate";

const REGISTER = "/merchant/register";
export const OFFER_TERMS = "/help/merchants/early-registration-offer";
/** Never interrupt purchase, sign-in or account flows. */
const SUPPRESSED = ["/checkout", "/bag", "/auth", "/account", "/styleguide"];

/** What happens after "Register now", in the merchants page's numbered style. */
const steps = (t: Translator, reward: string) => [
  { title: t("Register"), body: t("Create your merchant account in two minutes.") },
  { title: t("Get approved"), body: t("We review your shop and confirm your place.") },
  {
    title: t("Earn credit"),
    body: t("Up to {reward} for future {brand} services.", { reward, brand: brand.name }),
  },
];

/** Remembered for the browser session, so the offer shows once per visit. */
const seenThisVisit = () => merchantPromoSeenItem.read() !== null;
const markSeen = () => merchantPromoSeenItem.write(Date.now());

/**
 * Early-registration offer for prospective merchants (most visitors right
 * now): opens once per visit on whichever storefront page they land, after the
 * cookie choice and outside purchase, sign-in and account flows. "Register
 * now" and closing it (✕, Escape or the backdrop) both go to registration;
 * the terms link just closes it. Rendered only while places remain.
 */
export function EarlyRegistrationPromo() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Wait until the visitor has answered the cookie banner, so the two never overlap.
  const consentDecided = parseConsent(useClientCookie("consent")) !== null;
  const suppressed = SUPPRESSED.some((prefix) => pathname.startsWith(prefix));
  const reward = t.money(EARLY_REGISTRATION_OFFER.maxReward);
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
      size="lg"
      title={t("Register early, earn up to {reward}", { reward })}
      description={t(
        "The first {spots} merchant shops approved on {brand} earn up to {reward} in credit for future {brand} services.",
        { spots, brand: brand.name, reward },
      )}
      aside={
        <div className="relative h-36 overflow-hidden md:h-full md:min-h-[36rem]">
          <ProductImage
            src="/media/stock/panelGiftFramed-panel.jpg"
            alt=""
            fill
            loading="eager"
            sizes="(min-width: 768px) 440px, 100vw"
            className="object-cover"
          />
          {/* Repeats the title visually, so hidden from assistive technology. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-ink/80 via-ink/30 to-transparent p-5 text-surface md:p-10"
          >
            <p className="text-label">{t("Early registration")}</p>
            <p className="mt-1 font-display text-5xl md:mt-2 md:text-6xl xl:text-7xl">{reward}</p>
            <p className="mt-2 text-sm md:text-base">
              {t("In credit for the first {spots} approved shops", { spots })}
            </p>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-6 md:gap-8">
        {/* Single column on small tablets; too narrow beside the image until lg. */}
        <ol className="hidden gap-6 border-t border-line pt-6 sm:grid sm:grid-cols-3 md:hidden lg:grid">
          {steps(t, reward).map((step, i) => (
            <li key={step.title} className="flex flex-col gap-2">
              <span aria-hidden="true" className="font-display text-3xl text-ink-subtle">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-label">{step.title}</h3>
                <p className="text-sm text-ink-soft">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-4">
          <ButtonLink href={REGISTER} size="lg" fullWidth>
            {t("Register now")}
          </ButtonLink>
          <p className="text-sm text-ink-subtle">
            {t("Limited to the first {spots} approved shops.", { spots })}{" "}
            {/* Reading the terms only closes the offer; it stays on this visit's page. */}
            <Link href={OFFER_TERMS} onClick={() => setOpen(false)}>
              {t("Offer terms")}
            </Link>
          </p>
        </div>
      </div>
    </Modal>
  );
}
