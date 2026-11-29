import type { BrowserContext, Page } from "@playwright/test";
import { consentCookie, KEYS, stored } from "./storage";

/** Navigate and wait until React has hydrated, so clicks reach event handlers. */
export async function gotoReady(page: Page, path: string) {
  const response = await page.goto(path);
  await page.waitForSelector("html[data-hydrated]", { state: "attached" });
  return response;
}

/**
 * The merchant early-registration offer was already seen this visit, so it
 * doesn't cover pages under test (the offer itself: merchant-promo.spec.ts).
 */
export async function skipMerchantOffer(context: BrowserContext) {
  await context.addInitScript(([key, value]) => window.sessionStorage.setItem(key, value), [
    KEYS.merchantPromoSeen,
    stored(Date.now(), 2),
  ] as const);
}

/**
 * A returning visitor: cookie choice made, newsletter popup and merchant
 * early-registration offer already seen, and
 * its own forwarded IP, so per-IP rate limits never collide between tests.
 */
export async function asReturningVisitor(context: BrowserContext, baseURL: string | undefined) {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.${octet()}.${octet()}` });
  await context.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [
    KEYS.signupSeen,
    stored(Date.now(), 2),
  ] as const);
  await skipMerchantOffer(context);
  await context.addCookies([consentCookie(baseURL)]);
}
