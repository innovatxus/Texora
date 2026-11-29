"use client";

import { useMemo, useSyncExternalStore } from "react";
import { subscribeToBrowserState } from "@/lib/browser/storage";
import { isGranted, parseConsent, withPrivacySignal, type ConsentRecord } from "./consent-record";
import { privacySignal, readClientCookie } from "./cookies.client";
import type { StoredItem } from "./local";
import type { ClientCookieId, ConsentCategory } from "./registry";

/**
 * A stored value, kept in sync with writes from this tab and others.
 * Undefined during server rendering and hydration, so markup matches.
 */
export function useStoredItem<T>(item: StoredItem<T>): T | null | undefined {
  return useSyncExternalStore(
    subscribeToBrowserState,
    () => item.snapshot(),
    () => undefined,
  );
}

/** A readable cookie's (decoded) value; undefined on the server. */
export function useClientCookie(id: ClientCookieId): string | null | undefined {
  return useSyncExternalStore(
    subscribeToBrowserState,
    () => readClientCookie(id),
    () => undefined,
  );
}

/**
 * The visitor's consent in effect (a Global Privacy Control signal keeps
 * marketing off). `ready` is false on the server and during hydration.
 */
export function useConsent(): {
  ready: boolean;
  record: ConsentRecord | null;
  granted: (category: ConsentCategory) => boolean;
} {
  const raw = useClientCookie("consent");
  return useMemo(() => {
    const parsed = raw === undefined ? null : parseConsent(raw);
    const record = parsed && withPrivacySignal(parsed, privacySignal());
    return {
      ready: raw !== undefined,
      record,
      granted: (category: ConsentCategory) => isGranted(record, category),
    };
  }, [raw]);
}
