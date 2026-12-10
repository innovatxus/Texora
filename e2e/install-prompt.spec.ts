import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { asReturningVisitor, gotoReady } from "./support/helpers";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

/** A phone: touch, small screen, its browser's user agent; cookie choice made. */
async function phone(browser: Browser, baseURL: string | undefined, userAgent: string) {
  const context = await browser.newContext({
    baseURL,
    userAgent,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await asReturningVisitor(context, baseURL);
  return context;
}

async function openAndWait(context: BrowserContext, path: string) {
  const page = await context.newPage();
  await page.clock.install();
  await gotoReady(page, path);
  return page;
}

/** Long past the tip's delay, letting the page's client parts load in between. */
async function letTimePass(page: Page) {
  for (let i = 0; i < 3; i += 1) {
    await page.clock.runFor(16_000);
    await page.waitForTimeout(300);
  }
}

// One run covers it: the test sets up its own phone, whatever the project.
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phones are emulated in the test");
});

test("an iPhone gets the two steps, and closing keeps the tip away", async ({
  browser,
  baseURL,
}) => {
  const context = await phone(browser, baseURL, IPHONE);
  const page = await openAndWait(context, "/");
  const tip = page.getByRole("region", { name: "Get the Texora app" });
  await expect(tip).toBeHidden();
  // The tip mounts once the page's client parts load; keep time moving until it shows.
  await expect(async () => {
    await page.clock.runFor(16_000);
    await expect(tip).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await expect(tip).toContainText("Choose Add to Home Screen");
  await tip.getByRole("button", { name: "Close" }).click();
  await expect(tip).toBeHidden();

  await page.reload();
  await page.waitForSelector("html[data-hydrated]", { state: "attached" });
  await letTimePass(page);
  await expect(tip).toBeHidden();
  await context.close();
});

test("Android installs through the browser's own dialog", async ({ browser, baseURL }) => {
  const context = await phone(browser, baseURL, ANDROID);
  const page = await openAndWait(context, "/women");
  const tip = page.getByRole("region", { name: "Get the Texora app" });
  // Offered again on each try, in case the tip wasn't listening yet.
  await expect(async () => {
    // What Chrome fires when the site can be installed.
    await page.evaluate(() => {
      const offer = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
        prompt: async () => {
          (window as unknown as { prompted: boolean }).prompted = true;
        },
        userChoice: Promise.resolve({ outcome: "accepted" }),
      });
      window.dispatchEvent(offer);
    });
    await page.clock.runFor(16_000);
    await expect(tip).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await tip.getByRole("button", { name: "Add to home screen" }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { prompted?: boolean }).prompted))
    .toBe(true);
  await expect(tip).toBeHidden();
  await context.close();
});

test("never over a product's Add to bag bar, nor on a computer", async ({ browser, baseURL }) => {
  const iphone = await phone(browser, baseURL, IPHONE);
  const product = await openAndWait(iphone, "/women");
  const href = await product.locator('a[href^="/product/"]').first().getAttribute("href");
  await gotoReady(product, href ?? "/");
  await letTimePass(product);
  await expect(product.getByRole("region", { name: "Get the Texora app" })).toBeHidden();
  await iphone.close();

  const computer = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
  await asReturningVisitor(computer, baseURL);
  const home = await openAndWait(computer, "/");
  await letTimePass(home);
  await expect(home.getByRole("region", { name: "Get the Texora app" })).toBeHidden();
  await computer.close();
});

test("the app manifest and its icons are served", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const manifest = (await res.json()) as {
    name: string;
    display: string;
    icons: { src: string }[];
  };
  expect(manifest).toMatchObject({ name: "Texora", display: "standalone" });
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  expect((await request.get("/apple-icon.png")).ok()).toBe(true);
});
