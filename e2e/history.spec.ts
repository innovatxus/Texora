import { expect, test, type Page } from "@playwright/test";
import { asReturningVisitor, gotoReady } from "./support/helpers";
import { consentCookie } from "./support/storage";

const PASSWORD = "harbour-violet-lantern-31";
const PRODUCT = "/product/linen-camp-collar-shirt-men";
const PRODUCT_NAME = /Linen Camp-Collar Shirt/;

const local = (page: Page, key: string) =>
  page.evaluate((k) => window.localStorage.getItem(k), key);

/** Scrolls to the "Continue where you left off" row (below the fold by design). */
async function continueRow(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  return page.getByRole("region", { name: "Continue where you left off" });
}

test.describe("history and personalisation", () => {
  test.setTimeout(120_000);

  test.describe("with personalisation allowed", () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await asReturningVisitor(context, baseURL);
      await context.addCookies([consentCookie(baseURL, { personalization: true })]);
    });

    test("views and searches are remembered, de-duplicated, and continue on the home page", async ({
      page,
    }) => {
      await gotoReady(page, PRODUCT);
      await gotoReady(page, PRODUCT);
      await expect.poll(() => local(page, "tx_recently_viewed")).toContain("linen-camp-collar");
      const viewed = JSON.parse((await local(page, "tx_recently_viewed")) ?? "null");
      expect(viewed.d.items).toHaveLength(1);

      await gotoReady(page, "/men");
      await expect.poll(() => local(page, "tx_recent_categories")).toContain('"refId":"men"');

      await gotoReady(page, "/search?q=Linen");
      await expect
        .poll(() => local(page, "tx_recent_searches"), { timeout: 20_000 })
        .toContain('"refId":"linen"');

      await gotoReady(page, "/");
      const row = await continueRow(page);
      await expect(row).toBeVisible();
      await expect(row.getByRole("link", { name: "“Linen”" })).toHaveAttribute(
        "href",
        "/search?q=Linen",
      );
      await expect(row.getByRole("link", { name: "Men" })).toBeVisible();
      await expect(row.getByRole("link", { name: PRODUCT_NAME })).toBeVisible();

      // Clearing viewed products keeps the shortcuts.
      await row.getByRole("button", { name: "Clear history" }).click();
      await expect(row.getByRole("link", { name: PRODUCT_NAME })).toBeHidden();
      await expect(row.getByRole("link", { name: "Men" })).toBeVisible();
    });

    test("a recent search can be removed on its own", async ({ page }) => {
      // Results stream in after the page, and record the search as they render.
      await gotoReady(page, "/search?q=wool");
      await expect
        .poll(() => local(page, "tx_recent_searches"), { timeout: 20_000 })
        .toContain('"refId":"wool"');
      await gotoReady(page, "/search?q=linen");
      await expect
        .poll(() => local(page, "tx_recent_searches"), { timeout: 20_000 })
        .toContain('"refId":"linen"');
      await page.getByRole("button", { name: "Search" }).first().click();
      const recent = page.getByRole("dialog", { name: "Search" });
      await recent.getByRole("button", { name: "Remove “wool” from recent searches" }).click();
      await expect(recent.getByRole("link", { name: "wool" })).toBeHidden();
      await expect(recent.getByRole("link", { name: "linen", exact: true })).toBeVisible();
    });

    test("a guest's history joins their account, where it can be seen and deleted", async ({
      page,
    }, testInfo) => {
      await gotoReady(page, PRODUCT);
      await expect.poll(() => local(page, "tx_recently_viewed")).toContain("linen-camp-collar");

      const tag = `${testInfo.project.name.slice(0, 3)}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
      await gotoReady(page, "/auth/register");
      await page.getByRole("textbox", { name: "First name" }).fill("Ada");
      await page.getByRole("textbox", { name: "Last name" }).fill("Lovelace");
      await page
        .getByRole("textbox", { name: "Email", exact: true })
        .fill(`history-${tag}@example.com`);
      await page.getByRole("textbox", { name: "Password", exact: true }).fill(PASSWORD);
      await page.getByRole("button", { name: "Create account" }).click();
      await expect(page).toHaveURL((u) => u.pathname === "/account", { timeout: 30_000 });
      await page.waitForSelector("html[data-hydrated]", { state: "attached" });

      // The merge runs once the account page has loaded; the account then holds it.
      await expect
        .poll(
          async () => {
            await gotoReady(page, "/account/preferences");
            await expect(page.getByRole("heading", { name: "Your data & history" })).toBeVisible({
              timeout: 20_000,
            });
            return page
              .getByRole("region", { name: /Products you've viewed/ })
              .getByRole("link", { name: PRODUCT_NAME })
              .count();
          },
          { timeout: 60_000 },
        )
        .toBe(1);

      const data = page.getByRole("region", { name: "Your data & history" });
      await expect(data.getByText("Personalisation is on", { exact: false }).first()).toBeVisible();
      await data.getByRole("button", { name: "Clear all history" }).click();
      await expect(data.getByText("All your history has been deleted.")).toBeVisible();
      await expect(data.getByText("No products yet.")).toBeVisible();
      expect(await local(page, "tx_recently_viewed")).not.toContain("linen-camp-collar");

      await data.getByRole("button", { name: "Turn personalisation off" }).click();
      await expect(
        data.getByText("Personalisation is off, and your history has been deleted."),
      ).toBeVisible();
      const consent = (await page.context().cookies()).find((c) => c.name === "tx_consent");
      expect(decodeURIComponent(consent?.value ?? "")).toContain('"personalization":false');
    });
  });

  test("without personalisation nothing is remembered and the home page is unchanged", async ({
    page,
    context,
    baseURL,
  }) => {
    await asReturningVisitor(context, baseURL);
    await gotoReady(page, PRODUCT);
    await gotoReady(page, "/men");
    await gotoReady(page, "/search?q=linen");
    await gotoReady(page, "/");
    await continueRow(page);
    await expect(page.getByRole("heading", { name: "New arrivals" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Continue where you left off" })).toHaveCount(0);
    for (const key of ["tx_recently_viewed", "tx_recent_categories", "tx_recent_searches"]) {
      expect(await local(page, key)).toBeNull();
    }
    expect((await context.cookies()).some((c) => c.name === "tx_vid")).toBe(false);
  });
});
