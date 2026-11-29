import {
  ALL_DENIED,
  serializeConsent,
  type ConsentChoices,
} from "../../src/lib/storage/consent-record";
import { STORAGE } from "../../src/lib/storage/registry";

/** A value as lib/storage keeps it: `{ v, at, d }`. */
export function stored(data: unknown, version = 1): string {
  return JSON.stringify({ v: version, at: Date.now(), d: data });
}

export const KEYS = {
  bag: STORAGE.bag.name,
  checkout: STORAGE.checkout.name,
  signupSeen: STORAGE.signupSeen.name,
  merchantPromoSeen: STORAGE.merchantPromoSeen.name,
} as const;

/** The consent cookie for a visitor who chose (by default: necessary only). */
export function consentCookie(baseURL: string | undefined, choices: Partial<ConsentChoices> = {}) {
  return {
    name: "tx_consent",
    value: serializeConsent({ ...ALL_DENIED, ...choices }),
    url: baseURL ?? "http://localhost:3900",
  };
}
