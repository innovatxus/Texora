import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import {
  REGISTRY,
  THIRD_PARTY_COOKIES,
  type ConsentCategory,
  type RegistryEntry,
} from "../src/lib/storage/registry";
import { gotoReady, skipMerchantOffer } from "./support/helpers";

/**
 * Consent QA: after each choice, every cookie and storage key in the browser
 * is a registered one from an allowed category; the app keeps working with
 * storage blocked; the banner is keyboard-operable and causes no layout shift;
 * and nothing that identifies the shopper is readable by page scripts.
 */

const PRODUCT = "/product/linen-camp-collar-shirt-men";
const ENTRIES: readonly RegistryEntry[] = [...REGISTRY, ...THIRD_PARTY_COOKIES];

type Area = "cookie" | "local" | "session";

function entryFor(area: Area, key: string): RegistryEntry | undefined {
  return ENTRIES.find(
    (e) => e.kind === area && ("family" in e && e.family ? key.startsWith(e.name) : key === e.name),
  );
}

interface BrowserState {
  cookies: Array<{ name: string; value: string; httpOnly: boolean }>;
  local: Record<string, string>;
  session: Record<string, string>;
}

async function browserState(page: Page, context: BrowserContext): Promise<BrowserState> {
  const cookies = (await context.cookies()).map(({ name, value, httpOnly }) => ({
    name,
    value: decodeURIComponent(value),
    httpOnly,
  }));
  const { local, session } = await page.evaluate(() => {
    const dump = (s: Storage) =>
      Object.fromEntries(
        Array.from({ length: s.length }, (_, i) => s.key(i) ?? "").map((k) => [
          k,
          s.getItem(k) ?? "",
        ]),
      );
    return { local: dump(window.localStorage), session: dump(window.sessionStorage) };
  });
  return { cookies, local, session };
}

/** Every key present, with its registry category (or "unregistered"). */
function categorise(state: BrowserState): Array<{ key: string; category: string }> {
  const rows = [
    ...state.cookies.map((c) => ({ area: "cookie" as const, key: c.name })),
    ...Object.keys(state.local).map((key) => ({ area: "local" as const, key })),
    ...Object.keys(state.session).map((key) => ({ area: "session" as const, key })),
  ];
  return rows.map(({ area, key }) => ({
    key: `${area}:${key}`,
    category: entryFor(area, key)?.category ?? "unregistered",
  }));
}

/** A short visit that touches every feature that stores something. */
async function browse(page: Page) {
  await gotoReady(page, PRODUCT);
  await page.waitForSelector("[data-interactive]", { state: "attached" });
  await gotoReady(page, "/men");
  await gotoReady(page, "/search?q=linen");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  await gotoReady(page, "/");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
}

async function expectOnly(
  page: Page,
  context: BrowserContext,
  allowed: readonly ConsentCategory[],
  required: readonly string[],
) {
  // Let deferred writes (history, the visitor id on the next request) land.
  await page.reload();
  await page.waitForSelector("html[data-hydrated]", { state: "attached" });
  const rows = categorise(await browserState(page, context));
  const outside = rows.filter((r) => !(allowed as readonly string[]).includes(r.category));
  expect(outside, "keys outside the allowed categories, or unregistered").toEqual([]);
  const keys = rows.map((r) => r.key);
  for (const key of required) expect(keys).toContain(key);
  return rows;
}

test.describe("consent QA", () => {
  test.setTimeout(120_000);

  test.beforeEach(async ({ context }) => {
    await skipMerchantOffer(context);
  });

  test("Accept all: every key is registered, and personalisation is remembered", async ({
    page,
    context,
  }) => {
    await gotoReady(page, "/");
    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Accept all" })
      .click();
    await browse(page);
    await expectOnly(
      page,
      context,
      ["necessary", "functional", "personalization", "analytics", "marketing"],
      [
        "cookie:tx_consent",
        "cookie:tx_vid",
        "local:tx_recently_viewed",
        "local:tx_recent_searches",
        "local:tx_recent_categories",
      ],
    );
  });

  test("Reject all: only necessary keys", async ({ page, context }) => {
    await gotoReady(page, "/");
    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Reject all" })
      .click();
    await browse(page);
    await expectOnly(page, context, ["necessary"], ["cookie:tx_consent"]);
  });

  test("Customise (functional only): no personalisation or analytics keys", async ({
    page,
    context,
  }) => {
    await gotoReady(page, "/");
    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Customise" })
      .click();
    const settings = page.getByRole("dialog", { name: "Cookie settings" });
    await settings.getByRole("checkbox", { name: "Functional" }).check();
    await settings.getByRole("button", { name: "Save my choices" }).click();
    await browse(page);
    const rows = await expectOnly(
      page,
      context,
      ["necessary", "functional"],
      ["cookie:tx_consent"],
    );
    expect(rows.map((r) => r.key)).not.toContain("cookie:tx_vid");
    const consent = (await context.cookies()).find((c) => c.name === "tx_consent");
    expect(JSON.parse(decodeURIComponent(consent?.value ?? "null"))).toMatchObject({
      functional: true,
      personalization: false,
      analytics: false,
      marketing: false,
    });
  });

  test("with storage blocked (private mode), the site works without errors", async ({ page }) => {
    await page.addInitScript(() => {
      const blocked = () => {
        throw new DOMException("The operation is insecure.", "SecurityError");
      };
      for (const name of ["localStorage", "sessionStorage"] as const) {
        Object.defineProperty(window, name, { configurable: true, get: blocked });
      }
    });
    // Nothing can remember the newsletter and merchant offers were seen, so they may show:
    // close them as a shopper would.
    const signup = page.getByRole("dialog", { name: "15% off your first order" });
    await page.addLocatorHandler(signup, async () => {
      await signup.getByRole("button", { name: "Close" }).click();
    });
    // Closing the merchant offer goes to registration (by design); the shopper comes back.
    const merchantOffer = page.getByRole("dialog", { name: /^Register early/ });
    await page.addLocatorHandler(merchantOffer, async () => {
      await page.keyboard.press("Escape");
      await page.waitForURL(/\/merchant\/register/);
      await page.goBack();
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await gotoReady(page, "/");
    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Accept all" })
      .click();
    await gotoReady(page, PRODUCT);
    await page.waitForSelector("[data-interactive]", { state: "attached" });
    const sizes = page.getByRole("group", { name: /^Size/ });
    await sizes.locator("label").filter({ hasNotText: "out of stock" }).first().click();
    await page.getByRole("button", { name: "Add to bag", exact: true }).first().click();
    await expect(
      page.getByRole("dialog", { name: /^Bag/ }).getByText("Added to your bag"),
    ).toBeVisible();
    // Kept in memory for this page view, so recently viewed still works.
    await gotoReady(page, "/search?q=linen");
    expect(errors).toEqual([]);
  });

  test("the banner and settings work by keyboard alone, with focus kept in the dialog", async ({
    page,
  }) => {
    await gotoReady(page, "/");
    const banner = page.getByRole("region", { name: "Cookie consent" });
    const inBanner = () =>
      page.evaluate(
        () =>
          document.activeElement?.closest('[aria-label="Cookie consent"]') !== null &&
          document.activeElement?.tagName === "BUTTON",
      );
    let reached = false;
    for (let i = 0; i < 250 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await inBanner();
    }
    expect(reached, "a banner button can be reached with Tab").toBe(true);

    const customise = banner.getByRole("button", { name: "Customise" });
    await customise.focus();
    await page.keyboard.press("Enter");
    const settings = page.getByRole("dialog", { name: "Cookie settings" });
    await expect(settings).toBeVisible();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      expect(
        await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null),
      ).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(settings).toBeHidden();
    await expect(customise).toBeFocused();

    await banner.getByRole("button", { name: "Reject all" }).focus();
    await page.keyboard.press("Enter");
    await expect(banner).toBeHidden();
  });

  test("the banner causes no layout shift", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __shifts: Array<{ value: number; banner: boolean }> };
      w.__shifts = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & {
            value: number;
            hadRecentInput: boolean;
            sources?: Array<{ node?: Node | null }>;
          }
        >) {
          if (entry.hadRecentInput) continue;
          const banner = (entry.sources ?? []).some(
            (s) =>
              s.node instanceof Element && s.node.closest('[aria-label="Cookie consent"]') !== null,
          );
          w.__shifts.push({ value: entry.value, banner });
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await gotoReady(page, "/help/cookies");
    await expect(page.getByRole("region", { name: "Cookie consent" })).toBeVisible();
    await page.waitForTimeout(1_000);
    const shifts = await page.evaluate(
      () => (window as unknown as { __shifts: Array<{ value: number; banner: boolean }> }).__shifts,
    );
    expect(shifts.filter((s) => s.banner)).toEqual([]);
    expect(shifts.reduce((sum, s) => sum + s.value, 0)).toBeLessThan(0.1);
  });

  test("nothing that identifies a signed-in shopper is readable by page scripts", async ({
    page,
    context,
  }, testInfo) => {
    const tag = `${testInfo.project.name.slice(0, 3)}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
    const email = `qa-${tag}@example.com`;
    // Its own forwarded IP, so the per-IP sign-up limit never collides between tests.
    const octet = () => Math.floor(Math.random() * 254) + 1;
    await context.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.${octet()}.${octet()}` });
    await gotoReady(page, "/");
    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Accept all" })
      .click();
    await gotoReady(page, "/auth/register");
    await page.getByRole("textbox", { name: "First name" }).fill("Grace");
    await page.getByRole("textbox", { name: "Last name" }).fill(`Hopper${tag}`);
    await page.getByRole("textbox", { name: "Email", exact: true }).fill(email);
    await page
      .getByRole("textbox", { name: "Password", exact: true })
      .fill("harbour-violet-lantern-31");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL((u) => u.pathname === "/account", { timeout: 30_000 });
    await browse(page);
    await gotoReady(page, "/account");

    const state = await browserState(page, context);
    const readable = [
      ...state.cookies.filter((c) => !c.httpOnly).map((c) => `${c.name}=${c.value}`),
      ...Object.entries(state.local).map(([k, v]) => `${k}=${v}`),
      ...Object.entries(state.session).map(([k, v]) => `${k}=${v}`),
    ];
    for (const value of readable) {
      expect(value).not.toContain(email);
      expect(value).not.toContain(`Hopper${tag}`);
      expect(value).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    }
    // The session cookie is never readable by scripts.
    expect(state.cookies.find((c) => c.name === "__session")?.httpOnly).toBe(true);
  });
});
