import { describe, expect, it } from "vitest";
import { skipOptimizer } from "./optimizer";

describe("skipOptimizer", () => {
  it("serves merchant photos and SVGs as they are", () => {
    expect(skipOptimizer("/media/m/vendor/shop/5124299c-e530-4ae5-b422-a4b638d07986.webp")).toBe(
      true,
    );
    expect(skipOptimizer("/media/placeholders/dress.svg")).toBe(true);
  });

  it("still optimises the stock photography", () => {
    expect(skipOptimizer("/media/stock/womenDresses-tile.jpg")).toBe(false);
    expect(skipOptimizer(undefined)).toBe(false);
  });
});
