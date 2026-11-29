"use client";

import { useEffect } from "react";
import { CONSENT_CHANGED_EVENT, type ConsentRecord } from "@/lib/consent";
import { useBagStore } from "./bag";
import { useCheckoutStore } from "./checkout";
import { usePreferencesStore } from "./preferences";
import { useRecentlyViewedStore } from "./recentlyViewed";
import { useWishlistStore } from "./wishlist";

/**
 * Rehydrates persisted client stores after mount, so server and first client
 * render match. When personalisation is turned off, what this page still
 * holds in memory goes too (the stored copy is deleted by saveConsent).
 */
export function StoreHydration() {
  useEffect(() => {
    void useBagStore.persist.rehydrate();
    void useRecentlyViewedStore.persist.rehydrate();
    void useWishlistStore.persist.rehydrate();
    void useCheckoutStore.persist.rehydrate();
    void usePreferencesStore.persist.rehydrate();

    const onConsent = (event: Event) => {
      const record = (event as CustomEvent<ConsentRecord>).detail;
      if (!record.personalization) useRecentlyViewedStore.getState().clear();
    };
    window.addEventListener(CONSENT_CHANGED_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, onConsent);
  }, []);
  return null;
}
