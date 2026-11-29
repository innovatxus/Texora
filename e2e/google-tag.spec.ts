import { expect, test, type Page } from "@playwright/test";
import { gotoReady, skipMerchantOffer } from "./support/helpers";
import { KEYS, stored } from "./support/storage";

/**
 * Google Tag Manager with Consent Mode v2, against a build that has a
 * container configured. Runs only then:
 *
 *   NEXT_PUBLIC_GTM_ID=GTM-TEST123 npm run test:e2e -- e2e/google-tag.spec.ts
 *
 * Google is never contacted: its script is answered by a stub here, but
 * every request to it is still recorded.
 */
const CONTAINER = process.env.NEXT_PUBLIC_GTM_ID;
test.skip(!CONTAINER, "No Google Tag Manager container configured for this build");

const GOOGLE = /(^|\.)(googletagmanager\.com|google-analytics\.com|analytics\.google\.com)$/;

async function watchGoogle(page: Page): Promise<string[]> {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (GOOGLE.test(new URL(request.url()).hostname)) requests.push(request.url());
  });
  await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
    route.fulfill({ contentType: "text/javascript", body: "window.__gtmLoaded = true;" }),
  );
  return requests;
}

/** gtag calls and events on dataLayer, with Arguments objects as arrays. */
const dataLayer = (page: Page) =>
  page.evaluate(() =>
    ((window as Window & { dataLayer?: unknown[] }).dataLayer ?? []).map((entry) =>
      typeof entry === "object" && entry !== null && "length" in entry
        ? Array.from(entry as ArrayLike<unknown>)
        : entry,
    ),
  );

const denied = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
};

test.beforeEach(async ({ context }) => {
  await skipMerchantOffer(context);
});

test("nothing is requested from Google before consent or after Reject all", async ({ page }) => {
  const google = await watchGoogle(page);
  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toContain("googletagmanager.com");
  await gotoReady(page, "/");
  const queued = await dataLayer(page);
  expect(queued[0]).toEqual(["consent", "default", expect.objectContaining(denied)]);

  await page
    .getByRole("region", { name: "Cookie consent" })
    .getByRole("button", { name: "Reject all" })
    .click();
  await gotoReady(page, "/women");
  expect(google).toEqual([]);
  expect(await page.evaluate(() => "__gtmLoaded" in window)).toBe(false);
});

test("Accept all sends the update before GTM starts, then loads it once", async ({ page }) => {
  const google = await watchGoogle(page);
  await gotoReady(page, "/");
  await page
    .getByRole("region", { name: "Cookie consent" })
    .getByRole("button", { name: "Accept all" })
    .click();
  await expect.poll(() => page.evaluate(() => "__gtmLoaded" in window)).toBe(true);
  expect(google).toEqual([`https://www.googletagmanager.com/gtm.js?id=${CONTAINER}`]);

  const queued = await dataLayer(page);
  const update = queued.findIndex((e) => Array.isArray(e) && e[1] === "update");
  const start = queued.findIndex(
    (e) => typeof e === "object" && e !== null && (e as { event?: string }).event === "gtm.js",
  );
  expect(queued[update]).toEqual([
    "consent",
    "update",
    expect.objectContaining({ analytics_storage: "granted", ad_storage: "granted" }),
  ]);
  expect(start).toBeGreaterThan(update);

  // A full reload with consent already given loads it straight away, still once.
  await gotoReady(page, "/men");
  await expect.poll(() => page.evaluate(() => "__gtmLoaded" in window)).toBe(true);
  expect(google.filter((url) => url.includes("gtm.js"))).toHaveLength(2);
});

test("withdrawing consent sends a denied update and deletes Google's cookies", async ({
  page,
  context,
  baseURL,
}) => {
  await watchGoogle(page);
  // Already saw the newsletter offer, so scrolling to the footer doesn't open it.
  await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [
    KEYS.signupSeen,
    stored(Date.now(), 2),
  ] as const);
  await gotoReady(page, "/");
  await page
    .getByRole("region", { name: "Cookie consent" })
    .getByRole("button", { name: "Accept all" })
    .click();
  await context.addCookies([
    { name: "_ga", value: "GA1.1.1", url: baseURL ?? "http://localhost:3000" },
    { name: "_ga_TEST", value: "GS1.1.1", url: baseURL ?? "http://localhost:3000" },
  ]);
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await page
    .getByRole("dialog", { name: "Cookie settings" })
    .getByRole("button", { name: "Reject all" })
    .click();

  const queued = await dataLayer(page);
  const updates = queued.filter((e) => Array.isArray(e) && e[1] === "update");
  expect(updates.at(-1)).toEqual(["consent", "update", expect.objectContaining(denied)]);
  const names = (await context.cookies()).map((c) => c.name);
  expect(names).not.toContain("_ga");
  expect(names).not.toContain("_ga_TEST");
});
