import { createHash } from "node:crypto";
import {
  CATEGORY_INFO,
  COOKIES,
  OPTIONAL_CATEGORIES,
  REGISTRY,
  REGISTRY_UPDATED,
  STORAGE,
  type StorageEntry,
  THIRD_PARTY_COOKIES,
  entriesIn,
} from "./registry";

/** The registry as last published on the cookie policy. */
const POLICY = { updated: "2026-11-23", fingerprint: "b2801eb9ae5b4d28" };

describe("storage registry", () => {
  it("prefixes every key with tx_ (except the hosting session cookie)", () => {
    for (const entry of REGISTRY) {
      if (entry.name === "__session") continue;
      expect(entry.name).toMatch(/^tx_/);
    }
  });

  it("never registers the same browser key twice", () => {
    const keys = REGISTRY.map((e) => `${e.kind}:${e.name}`);
    expect(new Set(keys).size).toBe(keys.length);
    const legacy = (Object.values(STORAGE) as StorageEntry[]).flatMap((e) =>
      e.legacy ? [e.legacy.name] : [],
    );
    expect(new Set(legacy).size).toBe(legacy.length);
  });

  it("gives every entry a purpose, a provider and a lifetime", () => {
    for (const entry of REGISTRY) {
      expect(entry.purpose.length).toBeGreaterThan(10);
      expect(entry.provider).not.toBe("");
      expect(entry.maxAgeSeconds === null || entry.maxAgeSeconds > 0).toBe(true);
    }
  });

  it("keeps cookies httpOnly unless page scripts must read them", () => {
    const readable = Object.values(COOKIES)
      .filter((c) => !c.httpOnly)
      .map((c) => c.name);
    expect(readable).toEqual(["tx_consent"]);
  });

  it("keeps consent no longer than 13 months", () => {
    expect(COOKIES.consent.maxAgeSeconds).toBeLessThanOrEqual(395 * 24 * 60 * 60);
  });

  it("lists entries by category for the preferences centre", () => {
    expect(entriesIn("necessary").length).toBeGreaterThan(0);
    for (const category of OPTIONAL_CATEGORIES) {
      for (const entry of entriesIn(category)) expect(entry.category).toBe(category);
    }
  });

  it("dates the cookie policy whenever an entry changes", () => {
    // Changed the registry? Set REGISTRY_UPDATED to today, then copy the new
    // fingerprint from this failure into POLICY below.
    const fingerprint = createHash("sha256")
      .update(JSON.stringify([CATEGORY_INFO, REGISTRY, THIRD_PARTY_COOKIES]))
      .digest("hex")
      .slice(0, 16);
    expect({ updated: REGISTRY_UPDATED, fingerprint }).toEqual(POLICY);
  });

  it("lists third-party cookies only while their script is connected", () => {
    const analytics = (connected: boolean) =>
      entriesIn("analytics", connected ? ["googleTag"] : []).map((e) => e.name);
    expect(analytics(false)).not.toContain("_ga");
    expect(analytics(true)).toEqual(expect.arrayContaining(["_ga", "_ga_"]));
    expect(entriesIn("marketing", ["googleTag"]).map((e) => e.name)).toContain("_gcl_au");
    for (const entry of THIRD_PARTY_COOKIES) {
      expect(entry.category).not.toBe("necessary");
      expect(entry.purpose.length).toBeGreaterThan(10);
    }
  });
});
