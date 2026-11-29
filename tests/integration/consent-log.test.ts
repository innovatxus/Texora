import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

const { getFirebaseAdmin } = await import("@/lib/firebase/admin");
const { recordConsentDecision, CONSENT_LOG_RETENTION_DAYS } =
  await import("@/lib/storage/consent-log");

const { db } = getFirebaseAdmin();
const consentId = randomUUID();
const now = new Date("2026-11-21T10:00:00Z");

afterAll(async () => {
  const entries = await db.collection("consentLog").where("consentId", "==", consentId).get();
  await Promise.all(entries.docs.map((d) => d.ref.delete()));
});

describe("consent log", () => {
  it("keeps each signed-in decision as proof, with no IP address or other identifying detail", async () => {
    await recordConsentDecision(
      {
        consentId,
        uid: "user-1",
        choices: { functional: true, personalization: false, analytics: true, marketing: false },
        version: 2,
        gpc: true,
        source: "banner",
      },
      now,
    );
    await recordConsentDecision(
      {
        consentId,
        uid: "user-1",
        choices: { functional: false, personalization: false, analytics: false, marketing: false },
        version: 2,
        gpc: false,
        source: "preferences",
      },
      new Date(now.getTime() + 1000),
    );

    const entries = (
      await db.collection("consentLog").where("consentId", "==", consentId).get()
    ).docs
      .map((d) => d.data())
      .sort((a, b) => a.createdAt.toMillis() - b.createdAt.toMillis());
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({
      uid: "user-1",
      necessary: true,
      functional: true,
      analytics: true,
      marketing: false,
      gpc: true,
      version: 2,
      source: "banner",
      locale: "en-EG",
    });
    expect(entries[1]).toMatchObject({ uid: "user-1", analytics: false, source: "preferences" });
    for (const entry of entries) {
      expect(Object.keys(entry).sort()).toEqual(
        [
          "analytics",
          "consentId",
          "createdAt",
          "expiresAt",
          "functional",
          "gpc",
          "locale",
          "marketing",
          "necessary",
          "personalization",
          "source",
          "uid",
          "version",
        ].sort(),
      );
      const kept = entry.expiresAt.toDate().getTime() - entry.createdAt.toDate().getTime();
      expect(kept).toBe(CONSENT_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000);
    }
  });
});
