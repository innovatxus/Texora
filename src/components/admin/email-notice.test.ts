import { describe, expect, it } from "vitest";
import { withEmailNotice } from "./email-notice";

describe("withEmailNotice", () => {
  it("says the customer was emailed", () => {
    expect(withEmailNotice("Shipment added", { emailed: true })).toBe(
      "Shipment added. The customer has been emailed.",
    );
  });

  it("points staff to the email log when sending failed", () => {
    expect(withEmailNotice("Refunded", { emailed: false, amount: 100 })).toBe(
      "Refunded. The customer email wasn't sent; check the email log.",
    );
  });

  it("leaves other results alone", () => {
    expect(withEmailNotice("Saved", { saved: true })).toBe("Saved");
    expect(withEmailNotice("Saved", null)).toBe("Saved");
  });
});
