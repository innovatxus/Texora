import { expect, test } from "@playwright/test";
import { asReturningVisitor, gotoReady } from "./support/helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await asReturningVisitor(context, baseURL);
});

test.describe("Accessories and Cosmetics", () => {
  test("the header links to both sections", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1024, "Desktop header");
    await gotoReady(page, "/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Accessories", exact: true })).toHaveAttribute(
      "href",
      "/accessories",
    );
    await expect(nav.getByRole("link", { name: "Cosmetics", exact: true })).toHaveAttribute(
      "href",
      "/cosmetics",
    );
  });

  test("the Accessories page gathers women's and men's accessories", async ({ page }) => {
    const response = await page.goto("/accessories");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Accessories" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Men's bags", exact: true })).toHaveAttribute(
      "href",
      "/men/bags",
    );
  });

  test("Cosmetics is a department with its own categories", async ({ page }) => {
    const response = await page.goto("/cosmetics");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Shop all cosmetics" })).toBeVisible();
    const category = await page.goto("/cosmetics/skincare");
    expect(category?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Skincare" })).toBeVisible();
  });

  test("both read in Arabic", async ({ page }) => {
    await page.goto("/ar/cosmetics");
    await expect(page.getByRole("heading", { name: "تسوّق كل مستحضرات التجميل" })).toBeVisible();
    await page.goto("/ar/accessories");
    await expect(page.getByRole("heading", { level: 1, name: "إكسسوارات" })).toBeVisible();
  });
});

test("the header fits a 1024px screen in both languages", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  for (const path of ["/", "/ar"]) {
    await gotoReady(page, path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("Shot Studio has a partner page linked from the footer", async ({ page }) => {
  await gotoReady(page, "/");
  const footer = page.getByRole("navigation", { name: "Footer" });
  await expect(footer.getByRole("link", { name: "Shot Studio" })).toHaveAttribute(
    "href",
    "/partners/shot-studio",
  );
  const response = await page.goto("/partners/shot-studio");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Shot Studio" })).toBeVisible();
  // At the top and again beside the store details.
  const play = page.getByRole("link", { name: "Get it on Google Play" });
  await expect(play).toHaveCount(2);
  for (const link of await play.all())
    await expect(link).toHaveAttribute(
      "href",
      "https://play.google.com/store/apps/details?id=com.iktechsol.shotstudio",
    );
  const apple = page.getByRole("link", { name: "Download on the App Store" });
  await expect(apple).toHaveCount(2);
  await expect(apple.first()).toHaveAttribute(
    "href",
    "https://apps.apple.com/us/app/shot-studio-ai-photo-editor/id6824968096",
  );
  const needs = page.getByRole("region", { name: "What you need" });
  await expect(needs).toContainText("iOS or iPadOS 15 or later");
  await expect(needs).toContainText("Android");
  await expect(page.getByRole("heading", { name: "All 23 tools" })).toBeVisible();
  await expect(page.getByRole("img", { name: /virtual model/ })).toBeVisible();
  expect((await page.goto("/partners"))?.status()).toBe(200);
  await expect(page.getByRole("main").getByRole("link", { name: /Shot Studio/ })).toHaveAttribute(
    "href",
    "/partners/shot-studio",
  );
});

// Same PPR soft-404 limitation as unknown products (D-039): not-found page, noindex.
test("an unknown partner shows the not-found page", async ({ page }) => {
  await gotoReady(page, "/partners/nobody");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We can't find that page");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});
