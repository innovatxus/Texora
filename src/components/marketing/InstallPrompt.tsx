"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CloseIcon, ShareIcon } from "@/components/icons";
import { Button, IconButton } from "@/components/primitives";
import { parseConsent } from "@/lib/consent";
import { useClientCookie } from "@/lib/storage/hooks";
import { installTipSeenItem } from "@/lib/storage/items";
import { usePathname, useT } from "@/i18n/client";

/** Chrome and Samsung Internet's install offer (not in TypeScript's DOM types). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Where the early catcher keeps the offer, and the event it sends when one arrives. */
const OFFER_KEY = "__txInstallOffer";
const OFFER_EVENT = "tx:installoffer";

/**
 * Browsers can make their install offer while the page is still loading,
 * before React runs, and make it only once. This runs as the HTML is read:
 * it holds the offer (keeping the browser's own mini-bar away) for the tip.
 */
export function InstallOfferCatcher() {
  const js = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.${OFFER_KEY}=e;dispatchEvent(new Event("${OFFER_EVENT}"))});addEventListener("appinstalled",function(){window.${OFFER_KEY}=null;dispatchEvent(new Event("${OFFER_EVENT}"))});`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}

type OfferWindow = Window & { [OFFER_KEY]?: BeforeInstallPromptEvent | null };

const subscribeOffer = (onChange: () => void) => {
  window.addEventListener(OFFER_EVENT, onChange);
  return () => window.removeEventListener(OFFER_EVENT, onChange);
};
const currentOffer = () => (window as OfferWindow)[OFFER_KEY] ?? null;

const QUIET_DAYS = 30;
const DELAY_MS = 15_000;
/**
 * Never interrupt buying, signing in or account pages; product pages keep
 * their sticky Add to bag bar at the bottom of the screen.
 */
const SUPPRESSED = [
  "/checkout",
  "/bag",
  "/auth",
  "/account",
  "/order-confirmation",
  "/orders",
  "/product",
];

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPhone and iPad (iPadOS reports itself as a Mac with touch). */
const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

const isPhoneSized = () => window.matchMedia("(max-width: 1023px) and (pointer: coarse)").matches;

const recentlyClosed = () =>
  Date.now() - (installTipSeenItem.read() ?? 0) < QUIET_DAYS * 24 * 60 * 60 * 1000;

/**
 * A tip at the bottom of the screen to add Texora to the phone's home
 * screen. Android browsers that can install get an Install button (their
 * own install dialog); iPhones can't be offered one, so they get the two
 * steps. Shown on phones only, after the cookie choice, never over another
 * dialog or once installed; closing it keeps it away for 30 days.
 */
export function InstallPrompt() {
  const t = useT();
  const pathname = usePathname();
  const consentDecided = parseConsent(useClientCookie("consent")) !== null;
  const suppressed = SUPPRESSED.some((p) => pathname.startsWith(p));
  const offer = useSyncExternalStore(subscribeOffer, currentOffer, () => null);
  // Set once the delay has passed and the tip may show; null until then.
  const [platform, setPlatform] = useState<"android" | "ios" | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (suppressed || !consentDecided || isStandalone() || !isPhoneSized() || recentlyClosed())
      return;
    let timer = 0;
    const tryShow = () => {
      // Never on top of another dialog (cookie settings, newsletter, merchant offer): try again later.
      if (document.querySelector('[role="dialog"]')) {
        timer = window.setTimeout(tryShow, DELAY_MS);
        return;
      }
      setPlatform(isIos() ? "ios" : "android");
    };
    timer = window.setTimeout(tryShow, DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [suppressed, consentDecided]);

  // Android shows only with the browser's offer in hand, whenever it arrives.
  const mode = closed ? null : platform === "ios" ? "ios" : platform && offer ? "install" : null;

  const close = () => {
    installTipSeenItem.write(Date.now());
    setClosed(true);
  };

  const install = async () => {
    if (!offer) return;
    await offer.prompt();
    await offer.userChoice.catch(() => null);
    // An offer can be used once; either way, the browser has asked.
    (window as OfferWindow)[OFFER_KEY] = null;
    close();
  };

  if (!mode || suppressed) return null;
  return (
    <section
      aria-labelledby="install-tip-title"
      className="shadow-lg fixed inset-x-3 bottom-3 z-40 border border-line bg-surface p-4 pe-14 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <h2 id="install-tip-title" className="text-sm font-medium">
        {t("Get the Texora app")}
      </h2>
      {mode === "install" ? (
        <>
          <p className="mt-1 text-sm text-ink-soft">
            {t("Add Texora to your home screen to shop in one tap, full screen.")}
          </p>
          <Button size="sm" className="mt-3" onClick={install}>
            {t("Add to home screen")}
          </Button>
        </>
      ) : (
        <ol className="mt-1 flex flex-col gap-1 text-sm text-ink-soft">
          <li className="flex flex-wrap items-center gap-1">
            {t("1. Tap Share")}
            <ShareIcon className="size-4 text-ink" />
            {t("in your browser's bar.")}
          </li>
          <li>{t("2. Choose Add to Home Screen.")}</li>
        </ol>
      )}
      <IconButton
        label={t("Close")}
        icon={<CloseIcon />}
        variant="ghost"
        onClick={close}
        className="absolute end-1 top-1"
      />
    </section>
  );
}
