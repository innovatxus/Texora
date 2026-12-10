import { Suspense } from "react";
import { AccountSyncGate } from "@/components/account/AccountSyncGate";
import { BagDrawer } from "@/components/bag/BagDrawer";
import { ConsentBanner } from "@/components/marketing/ConsentBanner";
import { EarlyRegistrationOffer } from "@/components/merchant/EarlyRegistrationOffer";
import { InstallOfferCatcher, InstallPrompt } from "@/components/marketing/InstallPrompt";
import { SignupModal } from "@/components/marketing/SignupModal";
import { AnnouncementBar } from "@/components/navigation/AnnouncementBar";
import { Footer } from "@/components/navigation/Footer";
import { Header } from "@/components/navigation/Header";
import { SkipLink } from "@/components/navigation/Logo";
import { MobileNav } from "@/components/navigation/MobileNav";
import { SearchOverlay } from "@/components/navigation/SearchOverlay";
import { ANNOUNCEMENTS } from "@/config/announcements";
import { StoreHydration } from "@/stores/StoreHydration";
import { GoogleTag } from "@/components/analytics/GoogleTag";
import { CONNECTED_THIRD_PARTIES, GOOGLE_TAG_ID } from "@/lib/analytics/google-tag";

/**
 * Shopping chrome: announcement bar, header, footer and the global overlays
 * (search, bag, consent, the merchant early-registration offer and signup).
 */
export default function StorefrontLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <>
      <SkipLink />
      <AnnouncementBar announcements={ANNOUNCEMENTS} />
      <Header />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      <Footer />
      <MobileNav />
      <SearchOverlay />
      <BagDrawer />
      <ConsentBanner thirdParties={CONNECTED_THIRD_PARTIES} />
      {/* Reads the pathname: under a Suspense boundary so routes with request-time params still prerender their shell. */}
      <Suspense fallback={null}>
        <EarlyRegistrationOffer />
      </Suspense>
      <Suspense fallback={null}>
        <SignupModal />
      </Suspense>
      {/* In the HTML itself, so the browser's install offer is caught however early it comes. */}
      <InstallOfferCatcher />
      <Suspense fallback={null}>
        <InstallPrompt />
      </Suspense>
      {/* Request-time (session): its own boundary, so pages still prerender. */}
      <Suspense fallback={null}>
        <AccountSyncGate />
      </Suspense>
      {/* Loads only after analytics or marketing consent (and only when configured). */}
      {GOOGLE_TAG_ID && <GoogleTag containerId={GOOGLE_TAG_ID} />}
      <StoreHydration />
    </>
  );
}
