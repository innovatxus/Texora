import { describe, expect, it } from "vitest";
import { businessDocumentsNotice } from "./business-documents";

const signedUp = new Date("2026-11-01T10:00:00Z");
const at = (iso: string) => new Date(iso);

describe("businessDocumentsNotice", () => {
  it("gives six weeks from sign-up", () => {
    const notice = businessDocumentsNotice(
      { createdAt: signedUp, status: "active" },
      at("2026-11-01T10:00:00Z"),
    );
    expect(notice).toEqual({
      deadline: at("2026-12-13T10:00:00Z"),
      daysLeft: 42,
      overdue: false,
    });
  });

  it("counts down, with the last day still open", () => {
    expect(
      businessDocumentsNotice(
        { createdAt: signedUp, status: "active" },
        at("2026-12-13T09:00:00Z"),
      ),
    ).toMatchObject({ daysLeft: 1, overdue: false });
  });

  it("is overdue once the deadline passes", () => {
    expect(
      businessDocumentsNotice(
        { createdAt: signedUp, status: "suspended" },
        at("2026-12-13T10:00:00Z"),
      ),
    ).toMatchObject({ daysLeft: 0, overdue: true });
  });

  it("disappears once the documents are received, or the account is closed", () => {
    const later = at("2027-01-01T00:00:00Z");
    expect(
      businessDocumentsNotice(
        { createdAt: signedUp, status: "active", documentsReceivedAt: at("2026-11-20T00:00:00Z") },
        later,
      ),
    ).toBeNull();
    expect(businessDocumentsNotice({ createdAt: signedUp, status: "closed" }, later)).toBeNull();
  });
});
