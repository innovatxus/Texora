import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { REGISTRY } from "../src/lib/storage/registry";
import { gotoReady, skipMerchantOffer } from "./support/helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

async function acceptCookies(page: Page) {
  await page
    .getByRole("region", { name: "Cookie consent" })
    .getByRole("button", { name: "Accept all" })
    .click();
  await expect(page.getByRole("region", { name: "Cookie consent" })).toBeHidden();
}

// First-time shoppers: the merchant offer is covered in merchant-promo.spec.ts.
test.beforeEach(async ({ context }) => {
  await skipMerchantOffer(context);
});

test.describe("global shell", () => {
  test("has no axe violations, including the consent banner", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("region", { name: "Cookie consent" })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });

  test("skip link moves focus to the main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await skip.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("consent choice is remembered across visits", async ({ page }) => {
    await page.goto("/");
    await acceptCookies(page);
    const consent = (await page.context().cookies()).find((c) => c.name === "tx_consent");
    expect(decodeURIComponent(consent?.value ?? "")).toContain('"analytics":true');
    await page.reload();
    await expect(page.getByRole("region", { name: "Cookie consent" })).toBeHidden();
  });

  test("Reject all keeps only necessary storage, and withdrawing consent deletes data", async ({
    page,
  }) => {
    await gotoReady(page, "/");
    const banner = page.getByRole("region", { name: "Cookie consent" });
    await banner.getByRole("button", { name: "Reject all" }).click();
    await expect(banner).toBeHidden();
    const record = async () =>
      JSON.parse(
        decodeURIComponent(
          (await page.context().cookies()).find((c) => c.name === "tx_consent")?.value ?? "null",
        ),
      );
    expect(await record()).toMatchObject({ v: 2, necessary: true, personalization: false });

    // Without functional consent the newsletter popup can't remember being seen, so
    // scrolling half the page shows it once this visit: close it before going on.
    const popup = page.getByRole("dialog", { name: "15% off your first order" });
    // Scrolls again until it shows: the popup may still be loading under a busy run.
    await expect(async () => {
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      await expect(popup).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
    await popup.getByRole("button", { name: "Close" }).click();
    await expect(popup).toBeHidden();

    // Opt in to personalisation from the footer, search, then withdraw again.
    const settings = page.getByRole("dialog", { name: "Cookie settings" });
    await page.getByRole("button", { name: "Cookie settings" }).click();
    await expect(settings).toBeVisible();
    await settings.getByRole("checkbox", { name: "Personalisation" }).check();
    await settings.getByRole("button", { name: "Save my choices" }).click();
    await expect(settings).toBeHidden();
    expect(await record()).toMatchObject({ personalization: true });
    await page.getByRole("button", { name: "Search" }).first().click();
    await expect(page.getByLabel("Search products")).toBeFocused();
    await page.getByLabel("Search products").fill("linen");
    await page.keyboard.press("Enter");
    // The search is remembered as it's submitted; the results page itself can be
    // slow to render first under parallel test load (see the search test below).
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("tx_recent_searches")))
      .toContain("linen");
    await expect(page).toHaveURL(/\/search\?q=linen/, { timeout: 20_000 });
    await page.waitForSelector("html[data-hydrated]", { state: "attached" });
    await page.getByRole("button", { name: "Cookie settings" }).click();
    await expect(settings).toBeVisible();
    await settings.getByRole("checkbox", { name: "Personalisation" }).uncheck();
    await settings.getByRole("button", { name: "Save my choices" }).click();
    await expect(settings).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem("tx_recent_searches"))).toBeNull();
  });

  test("a Global Privacy Control signal keeps marketing off", async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }),
    );
    await page.goto("/");
    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Accept all" })
      .click();
    const consent = (await page.context().cookies()).find((c) => c.name === "tx_consent");
    expect(JSON.parse(decodeURIComponent(consent?.value ?? "null"))).toMatchObject({
      analytics: true,
      marketing: false,
    });
  });

  test("no third-party request is made before consent, or after Reject all", async ({
    page,
    baseURL,
  }) => {
    const site = new URL(baseURL ?? "http://localhost:3000").host;
    // The test emulators run locally; everything else must be this site.
    const local = /^(127\.0\.0\.1|localhost)(:\d+)?$/;
    const thirdParty: string[] = [];
    page.on("request", (request) => {
      const { host, protocol } = new URL(request.url());
      if (protocol.startsWith("http") && host !== site && !local.test(host)) {
        thirdParty.push(request.url());
      }
    });
    await gotoReady(page, "/");
    await gotoReady(page, "/women");
    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Reject all" })
      .click();
    await gotoReady(page, "/men");
    expect(thirdParty).toEqual([]);
  });

  test("the anonymous visitor id exists only while personalisation is allowed", async ({
    page,
    context,
  }) => {
    const visitorId = async () =>
      (await context.cookies()).find((c) => c.name === "tx_vid") ?? null;
    await gotoReady(page, "/");
    expect(await visitorId()).toBeNull();

    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Reject all" })
      .click();
    await gotoReady(page, "/women");
    expect(await visitorId()).toBeNull();

    await page.evaluate(() => window.dispatchEvent(new Event("texora:open-consent")));
    const settings = page.getByRole("dialog", { name: "Cookie settings" });
    await settings.getByRole("button", { name: "Accept all" }).click();
    await gotoReady(page, "/men");
    const cookie = await visitorId();
    expect(cookie?.value).toMatch(/^[0-9a-f-]{36}$/);
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");

    // The same id on later requests.
    await gotoReady(page, "/");
    expect((await visitorId())?.value).toBe(cookie?.value);

    await page.evaluate(() => window.dispatchEvent(new Event("texora:open-consent")));
    await settings.getByRole("button", { name: "Reject all" }).click();
    await expect.poll(visitorId).toBeNull();
  });

  test("the cookie settings dialog has no axe violations", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("region", { name: "Cookie consent" })
      .getByRole("button", { name: "Customise" })
      .click();
    await expect(page.getByRole("dialog", { name: "Cookie settings" })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });

  test("the cookie policy is linked from the banner, the settings and the footer", async ({
    page,
  }) => {
    await gotoReady(page, "/");
    const banner = page.getByRole("region", { name: "Cookie consent" });
    await expect(banner.getByRole("link", { name: "Cookie policy" })).toHaveAttribute(
      "href",
      "/help/cookies",
    );
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: "Cookie policy" }),
    ).toHaveAttribute("href", "/help/cookies");
    await banner.getByRole("button", { name: "Customise" }).click();
    const settings = page.getByRole("dialog", { name: "Cookie settings" });
    await settings.getByRole("link", { name: "cookie policy" }).click();
    // The dialog closes as the link is followed; the first load can be slow while other workers run.
    await expect(settings).toBeHidden();
    await expect(page).toHaveURL(/\/help\/cookies$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1, name: "Cookie policy" })).toBeVisible();
  });

  test("the cookie policy lists every cookie and opens the settings", async ({ page }) => {
    await gotoReady(page, "/help/cookies");
    const list = page.getByRole("region", { name: "What we use" });
    for (const entry of REGISTRY) {
      const name = "family" in entry && entry.family ? `${entry.name}*` : entry.name;
      await expect(list.getByText(name, { exact: true })).toBeVisible();
    }
    for (const category of [
      "Necessary",
      "Functional",
      "Personalisation",
      "Analytics",
      "Marketing",
    ]) {
      await expect(list.getByRole("heading", { level: 3, name: category })).toBeVisible();
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "Reject all" }).click();
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);

    await page
      .getByRole("region", { name: "Your choices" })
      .getByRole("button", { name: "Cookie settings" })
      .click();
    await expect(page.getByRole("dialog", { name: "Cookie settings" })).toBeVisible();
  });

  test("with reduced motion, overlays fade instead of moving", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await acceptCookies(page);
    await page.getByRole("button", { name: "Search" }).first().click();
    await expect(page.getByLabel("Search products")).toBeFocused();
    const frames = await page.evaluate(() =>
      document
        .getAnimations()
        .flatMap((a) => (a.effect instanceof KeyframeEffect ? a.effect.getKeyframes() : []))
        .map((frame) => ({ transform: frame.transform, opacity: frame.opacity })),
    );
    // The sheet still animates (a fade), but nothing moves.
    expect(frames.some((frame) => frame.opacity !== undefined)).toBe(true);
    expect(frames.filter((f) => f.transform !== undefined && f.transform !== "none")).toEqual([]);
  });

  test("search shows live results and returns focus on close", async ({ page }) => {
    await page.goto("/");
    await acceptCookies(page);
    const trigger = page.getByRole("button", { name: "Search" }).first();
    await trigger.click();
    const input = page.getByLabel("Search products");
    await expect(input).toBeFocused();
    await input.fill("linen");
    // The first search after the server starts builds the index from every live
    // product (then cached for hours), which can pass 5s under parallel test load.
    await expect(page.getByRole("link", { name: /Linen Camp-Collar Shirt/ })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText(/See all \d+ results for “linen”/)).toBeVisible();

    await input.fill("qqqqzzzz");
    await expect(page.getByText("No results for “qqqqzzzz”")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(input).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("the 404 page is branded and offers a way back", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("We can't find that page");
    await expect(page.getByRole("link", { name: "Go to the homepage" })).toBeVisible();
  });
});

test.describe("desktop mega menu", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, "Desktop navigation only");

  test("opens by keyboard and closes with Escape, returning focus", async ({ page }) => {
    await page.goto("/");
    await acceptCookies(page);
    const toggle = page.getByRole("button", { name: "Women menu", exact: true });
    await toggle.focus();
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("link", { name: "Dresses" }).first()).toBeVisible();

    await page.getByRole("link", { name: "Dresses" }).first().focus();
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
  });

  test("opens on hover after the intent delay", async ({ page }) => {
    await page.goto("/");
    await acceptCookies(page);
    await page.getByRole("link", { name: "Men", exact: true }).hover();
    await expect(page.getByRole("button", { name: "Men menu", exact: true })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(page.getByText("Coats made for the long season")).toBeVisible();
  });
});

test.describe("mobile navigation", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 1024, "Mobile navigation only");

  test("drills into a department and back", async ({ page }) => {
    await page.goto("/");
    await acceptCookies(page);
    expect(isMobile(page)).toBe(true);
    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Menu" });
    await expect(drawer).toBeVisible();

    await drawer.getByRole("button", { name: "Women, open submenu" }).click();
    await expect(drawer.getByRole("link", { name: "Dresses" })).toBeVisible();
    await expect(drawer.getByRole("button", { name: "All departments" })).toBeFocused();

    await drawer.getByRole("button", { name: "All departments" }).click();
    await expect(drawer.getByRole("button", { name: "Women, open submenu" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  });
});
