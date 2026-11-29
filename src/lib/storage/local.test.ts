import { z } from "zod";
import { ALL_DENIED, serializeConsent, type ConsentChoices } from "./consent-record";
import {
  clearCategory,
  persistStorage,
  resetMemoryForTests,
  storedFamily,
  storedItem,
} from "./local";

const DAY = 24 * 60 * 60 * 1000;

function consent(choices: Partial<ConsentChoices> | null) {
  document.cookie =
    choices === null
      ? "tx_consent=; max-age=0"
      : `tx_consent=${serializeConsent({ ...ALL_DENIED, ...choices })}`;
}

// A necessary key (wishlist sync marker) and an optional one (grid layout, functional).
const necessary = storedItem("syncedAccount", { schema: z.string(), version: 1 });
const functional = storedItem("gridDesktop", { schema: z.enum(["2", "3", "4"]), version: 1 });
const searches = storedItem("recentSearches", { schema: z.array(z.string()).max(6), version: 1 });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetMemoryForTests();
  consent(null);
  vi.useRealTimers();
});

describe("stored items", () => {
  it("saves necessary values in a versioned envelope", () => {
    necessary.write("uid-1");
    const raw = JSON.parse(localStorage.getItem("tx_synced_uid") ?? "null");
    expect(raw).toMatchObject({ v: 1, d: "uid-1" });
    expect(typeof raw.at).toBe("number");
    expect(necessary.read()).toBe("uid-1");
  });

  it("keeps optional values in memory only until their category is granted", () => {
    functional.write("3");
    expect(localStorage.getItem("tx_grid_desktop")).toBeNull();
    expect(functional.read()).toBe("3");

    consent({ functional: true });
    functional.write("2");
    expect(localStorage.getItem("tx_grid_desktop")).not.toBeNull();
    expect(functional.read()).toBe("2");
  });

  it("drops corrupt, invalid and other-version values quietly", () => {
    localStorage.setItem("tx_synced_uid", "{not json");
    expect(necessary.read()).toBeNull();
    expect(localStorage.getItem("tx_synced_uid")).toBeNull();

    localStorage.setItem("tx_synced_uid", JSON.stringify({ v: 1, at: Date.now(), d: 42 }));
    expect(necessary.read()).toBeNull();

    localStorage.setItem("tx_synced_uid", JSON.stringify({ v: 9, at: Date.now(), d: "uid" }));
    expect(necessary.read()).toBeNull();
  });

  it("upgrades older versions with migrate", () => {
    const seen = storedItem("merchantPromoSeen", {
      schema: z.number(),
      version: 2,
      migrate: (d) => (typeof d === "string" ? Number(d) : d),
    });
    sessionStorage.setItem(
      "tx_merchant_promo_seen",
      JSON.stringify({ v: 1, at: Date.now(), d: "123" }),
    );
    expect(seen.read()).toBe(123);
  });

  it("expires values after the registry lifetime", () => {
    consent({ personalization: true });
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01"));
    searches.write(["linen"]);
    vi.setSystemTime(new Date(Date.parse("2026-01-01") + 89 * DAY));
    expect(searches.read()).toEqual(["linen"]);
    vi.setSystemTime(new Date(Date.parse("2026-01-01") + 91 * DAY));
    expect(searches.read()).toBeNull();
    expect(localStorage.getItem("tx_recent_searches")).toBeNull();
  });

  it("refuses values over the size cap", () => {
    necessary.write("x".repeat(500));
    expect(localStorage.getItem("tx_synced_uid")).toBeNull();
    expect(necessary.read()).toBeNull();
  });

  it("keeps working when storage is blocked", () => {
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    expect(() => necessary.write("uid-2")).not.toThrow();
    expect(necessary.read()).toBe("uid-2");
    blocked.mockRestore();
  });

  it("keeps snapshots stable between changes", () => {
    necessary.write("uid-3");
    expect(necessary.snapshot()).toBe(necessary.snapshot());
    const list = storedItem("helpfulVotes", { schema: z.array(z.string()), version: 1 });
    list.write(["a"]);
    const first = list.snapshot();
    expect(list.snapshot()).toBe(first);
    list.write(["a", "b"]);
    expect(list.snapshot()).toEqual(["a", "b"]);
  });
});

describe("keys from before the registry", () => {
  it("moves necessary values across straight away", () => {
    localStorage.setItem("texora-synced-uid", "uid-old");
    expect(necessary.read()).toBe("uid-old");
    expect(localStorage.getItem("texora-synced-uid")).toBeNull();
    expect(localStorage.getItem("tx_synced_uid")).not.toBeNull();
  });

  it("leaves optional values alone until the visitor chooses, then moves or deletes them", () => {
    localStorage.setItem("texora-grid-desktop", "3");
    expect(functional.read()).toBeNull();
    expect(localStorage.getItem("texora-grid-desktop")).toBe("3");

    consent({ functional: true });
    expect(functional.read()).toBe("3");
    expect(localStorage.getItem("texora-grid-desktop")).toBeNull();

    localStorage.setItem("texora-recent-searches", JSON.stringify(["coat"]));
    expect(searches.read()).toBeNull();
    expect(localStorage.getItem("texora-recent-searches")).toBeNull();
  });
});

describe("families", () => {
  it("stores one value per id", () => {
    const link = storedFamily("paymentLink", { schema: z.string(), version: 1 });
    link("o1").write("https://accept.paymob.com/1");
    expect(link("o1").read()).toBe("https://accept.paymob.com/1");
    expect(link("o2").read()).toBeNull();
    expect(sessionStorage.getItem("tx_pay_o1")).not.toBeNull();
  });
});

describe("clearCategory", () => {
  it("deletes a category's current and old keys, including families, and nothing else", () => {
    consent({ analytics: true, personalization: true });
    const tracked = storedFamily("trackedEvents", { schema: z.literal("1"), version: 1 });
    tracked("purchase-1").write("1");
    sessionStorage.setItem("texora-tracked-purchase-0", "1");
    searches.write(["linen"]);
    necessary.write("uid-4");

    clearCategory("analytics");
    expect(sessionStorage.getItem("tx_tracked_purchase-1")).toBeNull();
    expect(sessionStorage.getItem("texora-tracked-purchase-0")).toBeNull();
    expect(searches.read()).toEqual(["linen"]);

    clearCategory("personalization");
    expect(localStorage.getItem("tx_recent_searches")).toBeNull();
    clearCategory("necessary");
    expect(necessary.read()).toBe("uid-4");
  });
});

describe("persistStorage", () => {
  const schema = z.object({ items: z.array(z.string()) });

  it("validates the store's state and passes older versions to its migrate", () => {
    const storage = persistStorage("wishlist", schema, 2);
    storage.setItem("tx_wishlist", { state: { items: ["p1"] }, version: 2 });
    expect(storage.getItem("tx_wishlist")).toEqual({ state: { items: ["p1"] }, version: 2 });

    localStorage.setItem(
      "tx_wishlist",
      JSON.stringify({ v: 2, at: Date.now(), d: { items: [1] } }),
    );
    expect(storage.getItem("tx_wishlist")).toBeNull();

    localStorage.setItem("tx_wishlist", JSON.stringify({ v: 1, at: Date.now(), d: { old: true } }));
    expect(storage.getItem("tx_wishlist")).toEqual({ state: { old: true }, version: 1 });
  });

  it("reads a zustand value saved under the old key", () => {
    localStorage.setItem(
      "texora-wishlist",
      JSON.stringify({ state: { items: ["p9"] }, version: 2 }),
    );
    const storage = persistStorage("wishlist", schema, 2);
    expect(storage.getItem("tx_wishlist")).toEqual({ state: { items: ["p9"] }, version: 2 });
    expect(localStorage.getItem("texora-wishlist")).toBeNull();
  });
});
