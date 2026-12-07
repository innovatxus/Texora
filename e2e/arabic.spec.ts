import { expect, test } from "@playwright/test";
import { asReturningVisitor, gotoReady } from "./support/helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await asReturningVisitor(context, baseURL);
});

test.describe("Arabic shop", () => {
  // The header's language switch and department links show on wide screens.
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1280, "Uses the wide-screen header");
  test.describe("with an Arabic browser", () => {
    test.use({ locale: "ar-EG" });

    test("opens in Arabic, right to left", async ({ page }) => {
      await gotoReady(page, "/");
      await expect(page).toHaveURL((u) => u.pathname === "/ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.locator("html")).toHaveAttribute("lang", "ar-EG");
      await expect(page.getByRole("link", { name: "حريمي" }).first()).toBeVisible();
    });

    test("lists and shows products in Arabic", async ({ page }) => {
      await gotoReady(page, "/women");
      await expect(page).toHaveURL((u) => u.pathname === "/ar/women");
      await expect(page.getByText(/\d+ منتج|منتجين|منتج واحد/).first()).toBeVisible();
      // Links stay in Arabic.
      const href = await page.locator('a[href*="/product/"]').first().getAttribute("href");
      expect(href).toMatch(/^\/ar\/product\//);
      await gotoReady(page, href ?? "/ar");
      await expect(page.getByRole("button", { name: "أضف للشنطة" })).toBeVisible();
      // Search engines see both languages.
      await expect(page.locator('link[rel="alternate"][hreflang="en-EG"]')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        /\/ar\/product\//,
      );
    });

    test("the back office works in Arabic too", async ({ page }) => {
      await gotoReady(page, "/admin/sign-in");
      await expect(page).toHaveURL((u) => u.pathname === "/ar/admin/sign-in");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await page.locator("#signin-email").fill("admin@texora.test");
      await page.locator("#signin-password").fill("Texora-demo-1");
      await page.locator('form button[type="submit"]').click();
      await expect(page).toHaveURL((u) => u.pathname === "/ar/admin", { timeout: 30_000 });
      await expect(page.getByRole("heading", { level: 1, name: "لوحة التحكم" })).toBeVisible();
    });
  });

  test("the switcher changes language and remembers it", async ({ page }) => {
    await gotoReady(page, "/women");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await page.getByRole("button", { name: "العربية", exact: true }).first().click();
    await expect(page).toHaveURL((u) => u.pathname === "/ar/women", { timeout: 30_000 });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

    // The choice is remembered for English links too.
    await gotoReady(page, "/help");
    await expect(page).toHaveURL((u) => u.pathname === "/ar/help");

    await page.getByRole("button", { name: "English", exact: true }).first().click();
    await expect(page).toHaveURL((u) => u.pathname === "/help", { timeout: 30_000 });
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await gotoReady(page, "/women");
    await expect(page).toHaveURL((u) => u.pathname === "/women");
  });

  test("/en addresses point to the plain English ones", async ({ page }) => {
    const response = await page.request.get("/en/women", { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toMatch(/\/women$/);
  });

  test("unknown Arabic pages answer 404 in Arabic", async ({ page }) => {
    const response = await page.goto("/ar/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByText("مش لاقيين الصفحة دي")).toBeVisible();
  });
});

test.describe("Arabic merchant portal", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1280, "Uses the wide-screen header");
  test.use({ locale: "ar-EG" });

  test("merchants sign in and work in Arabic, right to left", async ({
    page,
    context,
    baseURL,
  }) => {
    await asReturningVisitor(context, baseURL);
    await gotoReady(page, "/merchant/sign-in");
    await expect(page).toHaveURL((u) => u.pathname === "/ar/merchant/sign-in");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("دخول التجار");
    await page.locator("#signin-identifier").fill("harbor-pine@merchants.texora.test");
    await page.locator("#signin-password").fill("Texora-demo-1");
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL((u) => u.pathname === "/ar/merchant", { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "خطوات التجهيز" })).toBeVisible();
    await gotoReady(page, "/ar/merchant/products");
    await expect(page.getByRole("link", { name: "أضف منتج" }).first()).toBeVisible();
  });
});
