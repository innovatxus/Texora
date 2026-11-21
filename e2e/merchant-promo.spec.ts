import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { gotoReady } from "./support/helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const TITLE = "Register early, earn up to EGP 5,000";

// A first visit to the merchant page: cookie choice made, but the offer not yet seen.
test.beforeEach(async ({ context, baseURL }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.${octet()}.${octet()}` });
  await context.addCookies([
    {
      name: "tx_consent",
      value: encodeURIComponent(
        JSON.stringify({ version: 1, analytics: false, marketing: false, decidedAt: Date.now() }),
      ),
      url: baseURL ?? "http://localhost:3900",
    },
  ]);
});

test.describe("merchant early-registration offer", () => {
  test("opens on the first visit and passes WCAG 2.2 AA", async ({ page }) => {
    await gotoReady(page, "/merchants");
    const dialog = page.getByRole("dialog", { name: TITLE });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription(
      "The first 100 merchant shops approved on Texora earn up to EGP 5,000 in credit for future Texora services.",
    );
    await expect(dialog.getByRole("link", { name: "Register now" })).toHaveAttribute(
      "href",
      "/merchant/register",
    );
    const { violations } = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .withTags(WCAG_TAGS)
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  test("closing it goes to merchant registration", async ({ page }) => {
    await gotoReady(page, "/merchants");
    const dialog = page.getByRole("dialog", { name: TITLE });
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(page).toHaveURL((u) => u.pathname === "/merchant/register");
  });

  test("Escape also goes to merchant registration", async ({ page }) => {
    await gotoReady(page, "/merchants");
    await expect(page.getByRole("dialog", { name: TITLE })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL((u) => u.pathname === "/merchant/register");
  });

  test("Register now goes to merchant registration", async ({ page }) => {
    await gotoReady(page, "/merchants");
    await page
      .getByRole("dialog", { name: TITLE })
      .getByRole("link", { name: "Register now" })
      .click();
    await expect(page).toHaveURL((u) => u.pathname === "/merchant/register");
  });

  test("Offer terms opens the terms page instead of registration", async ({ page }) => {
    await gotoReady(page, "/merchants");
    await page
      .getByRole("dialog", { name: TITLE })
      .getByRole("link", { name: "Offer terms" })
      .click();
    await expect(page).toHaveURL((u) => u.pathname === "/help/merchants/early-registration-offer");
    await expect(
      page.getByRole("heading", { level: 1, name: "Early-registration offer" }),
    ).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  test("shows only once per visit", async ({ page }) => {
    await gotoReady(page, "/merchants");
    await expect(page.getByRole("dialog", { name: TITLE })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL((u) => u.pathname === "/merchant/register");
    await gotoReady(page, "/merchants");
    await expect(page.getByRole("heading", { level: 1, name: "Sell on Texora" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("merchant early-registration offer, site-wide", () => {
  test("opens on whichever storefront page the visitor lands", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(page.getByRole("dialog", { name: TITLE })).toBeVisible();
  });

  test("never interrupts the bag", async ({ page }) => {
    await gotoReady(page, "/bag");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(1000);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("merchant early-registration offer, before the cookie choice", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("waits until the cookie banner is answered", async ({ page, context }) => {
    await context.clearCookies();
    await gotoReady(page, "/merchants");
    await expect(page.getByRole("region", { name: /cookie/i })).toBeVisible();
    await page.waitForTimeout(1000);
    await expect(page.getByRole("dialog", { name: TITLE })).toHaveCount(0);
  });
});
