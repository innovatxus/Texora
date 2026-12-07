import { isOnSaleNow } from "./on-sale";

describe("products on sale now", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");
  it("counts live products and scheduled ones whose time has come", () => {
    expect(isOnSaleNow({ status: "live" }, now)).toBe(true);
    expect(isOnSaleNow({ status: "scheduled", publishAt: new Date(now - 60_000) }, now)).toBe(true);
    expect(isOnSaleNow({ status: "scheduled", publishAt: new Date(now + 60_000) }, now)).toBe(
      false,
    );
    expect(isOnSaleNow({ status: "scheduled" }, now)).toBe(false);
    expect(isOnSaleNow({ status: "draft" }, now)).toBe(false);
  });
});
