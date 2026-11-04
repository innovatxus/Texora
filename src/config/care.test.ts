import { toggleCareLine } from "./care";

describe("care choices", () => {
  it("adds and removes a line", () => {
    expect(toggleCareLine([], "Line dry")).toEqual(["Line dry"]);
    expect(toggleCareLine(["Line dry"], "Line dry")).toEqual([]);
  });

  it("keeps one choice for washing, and the merchant's own lines", () => {
    expect(
      toggleCareLine(["Machine wash cold (30°C)", "My own note", "Line dry"], "Hand wash cold"),
    ).toEqual(["My own note", "Line dry", "Hand wash cold"]);
    expect(toggleCareLine(["Line dry"], "Dry flat")).toEqual(["Line dry", "Dry flat"]);
  });

  it("stops at eight lines", () => {
    const full = Array.from({ length: 8 }, (_, i) => `Note ${i}`);
    expect(toggleCareLine(full, "Line dry")).toEqual(full);
  });
});
