import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { asReturningVisitor, gotoReady } from "./support/helpers";
import { staffSignIn } from "./support/merchant";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.beforeEach(async ({ context, baseURL }) => {
  await asReturningVisitor(context, baseURL);
});

/** The seeded Harbor & Pine merchant: approved, with delivered orders. */
async function merchantSignIn(page: Page) {
  await gotoReady(page, "/merchant/sign-in");
  await page.locator("#signin-identifier").fill("harbor-pine@merchants.texora.test");
  await page.locator("#signin-password").fill("Texora-demo-1");
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL((u) => u.pathname === "/merchant", { timeout: 30_000 });
  await page.waitForSelector("html[data-hydrated]", { state: "attached" });
}

test.describe("merchant analytics", () => {
  test("a merchant sees their own sales and the anonymised market", async ({ page }) => {
    await merchantSignIn(page);
    // The home page sums up the month and links to the details.
    await expect(page.getByRole("heading", { name: "Sales, last 30 days" })).toBeVisible();
    await page.getByRole("link", { name: "See analytics" }).click();
    await expect(page).toHaveURL((u) => u.pathname === "/merchant/analytics");
    await expect(page.getByRole("heading", { name: "Analytics", level: 1 })).toBeVisible();

    const sales = page.getByRole("region", { name: "Your sales" });
    await expect(sales.getByText("Net sales").first()).toBeVisible();
    await expect(page.getByRole("table").first()).toBeVisible();
    // Three approved shops sold, so the market shows; never a competitor's name.
    await expect(page.getByText("Orders across Texora")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Top categories" })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText("Maison Rue");
    await expect(page.getByRole("main")).not.toContainText("Studio Ines");

    // Periods are links, so the choice is kept in the address.
    await page.getByRole("link", { name: "90 days" }).click();
    await expect(page).toHaveURL((u) => u.searchParams.get("days") === "90");
    await expect(page.getByRole("link", { name: "90 days" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations).toEqual([]);
  });

  test("in Arabic, right to left", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "language covered once");
    await merchantSignIn(page);
    await gotoReady(page, "/ar/merchant/analytics");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "التحليلات", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "السوق" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations).toEqual([]);
  });
});

test.describe("marketplace analytics", () => {
  test("the team sees every shop's sales and the commission earned", async ({ page }) => {
    await staffSignIn(page, "admin@texora.test");
    await gotoReady(page, "/admin/reports");
    await expect(page.getByRole("heading", { name: "Marketplace analytics" })).toBeVisible();
    await expect(page.getByText("Commission earned")).toBeVisible();
    const merchants = page.getByRole("region", { name: "Sales per merchant" });
    for (const shop of ["Harbor & Pine", "Maison Rue", "Studio Ines"])
      await expect(merchants.getByRole("link", { name: shop })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations).toEqual([]);
  });

  test("staff without reporting access can't open it", async ({ page }) => {
    await staffSignIn(page, "customer-service@texora.test");
    const response = await page.goto("/admin/reports");
    expect(response?.status()).toBe(403);
  });
});
