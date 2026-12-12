import { describe, expect, it } from "vitest";
import { privatePaths, robotsRuleMatches } from "./robots-paths";

const blocked = (path: string) => privatePaths().some((rule) => robotsRuleMatches(rule, path));

describe("robots.txt private paths", () => {
  it.each([
    "/admin",
    "/admin/orders",
    "/merchant",
    "/merchant/products/123",
    "/account/orders",
    "/checkout",
    "/bag",
    "/ar/checkout",
    "/ar/merchant/sign-in",
    "/ar/account",
  ])("keeps %s out of search", (path) => expect(blocked(path)).toBe(true));

  it.each([
    "/",
    "/merchants",
    "/ar/merchants",
    "/women/dresses",
    "/cosmetics/skincare",
    "/accessories",
    "/product/linen-shirt",
    "/ar/product/linen-shirt",
    "/partners/shot-studio",
    "/help/merchants",
    "/shops/some-shop",
  ])("lets search engines index %s", (path) => expect(blocked(path)).toBe(false));
});
