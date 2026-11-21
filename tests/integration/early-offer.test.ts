import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

const { getFirebaseAdmin } = await import("@/lib/firebase/admin");
const { claimEarlyOfferPlace, readEarlyOfferOpen } = await import("@/lib/merchant/early-offer");
const { EARLY_REGISTRATION_OFFER } = await import("@/config/merchant");

const { db } = getFirebaseAdmin();
const run = randomUUID().slice(0, 8);
const counter = db.collection("settings").doc("earlyRegistrationOffer");
const shopIds: string[] = [];
const now = new Date("2026-11-20T10:00:00Z");

async function shop(tag: string) {
  const id = `early-${tag}-${run}`;
  shopIds.push(id);
  await db
    .collection("shops")
    .doc(id)
    .set({ id, name: `Shop ${tag}`, status: "approved" });
  return id;
}
const placeOf = async (id: string) =>
  (await db.collection("shops").doc(id).get()).get("earlyOffer.place") as number | undefined;

afterAll(async () => {
  for (const id of shopIds) {
    await db
      .collection("shops")
      .doc(id)
      .delete()
      .catch(() => {});
  }
  await counter.delete().catch(() => {});
});

describe("early-registration offer places", () => {
  it("gives approved shops the next places, in order", async () => {
    await counter.set({ placesTaken: 40 });
    const first = await shop("a");
    const second = await shop("b");
    await expect(claimEarlyOfferPlace(first, now)).resolves.toBe(41);
    await expect(claimEarlyOfferPlace(second, now)).resolves.toBe(42);
    expect(await placeOf(first)).toBe(41);
    expect((await counter.get()).get("placesTaken")).toBe(42);
  });

  it("keeps a shop's place when it's approved again (e.g. after a suspension)", async () => {
    const id = await shop("again");
    const place = await claimEarlyOfferPlace(id, now);
    await expect(claimEarlyOfferPlace(id, now)).resolves.toBe(place);
    expect((await counter.get()).get("placesTaken")).toBe(place);
  });

  it("never gives two simultaneous approvals the same place", async () => {
    await counter.set({ placesTaken: 10 });
    const ids = await Promise.all(["p1", "p2", "p3", "p4"].map(shop));
    const places = await Promise.all(ids.map((id) => claimEarlyOfferPlace(id, now)));
    expect([...places].sort()).toEqual([11, 12, 13, 14]);
  });

  it(`stops at ${EARLY_REGISTRATION_OFFER.spots} places and closes the offer`, async () => {
    await counter.set({ placesTaken: EARLY_REGISTRATION_OFFER.spots - 1 });
    await expect(readEarlyOfferOpen()).resolves.toBe(true);
    const last = await shop("last");
    const late = await shop("late");
    await expect(claimEarlyOfferPlace(last, now)).resolves.toBe(EARLY_REGISTRATION_OFFER.spots);
    await expect(claimEarlyOfferPlace(late, now)).resolves.toBeNull();
    expect(await placeOf(late)).toBeUndefined();
    await expect(readEarlyOfferOpen()).resolves.toBe(false);
  });
});
