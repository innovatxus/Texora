import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { EARLY_REGISTRATION_OFFER } from "@/config/merchant";
import { invalidate } from "@/lib/admin/revalidate";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

/**
 * The early-registration offer: the first `spots` shops Texora approves earn
 * credit for future Texora services. Places are counted in one document and
 * taken in a transaction, so two approvals at once never share a place.
 */
const COUNTER = () => getFirebaseAdmin().db.collection("settings").doc("earlyRegistrationOffer");
const TAG = "early-offer";

/** Shops that have taken a place so far. */
async function placesTaken(): Promise<number> {
  const snapshot = await COUNTER().get();
  return Number(snapshot.get("placesTaken") ?? 0);
}

/**
 * Gives an approved shop the next place, once. A shop keeps its place through
 * suspension and reinstatement; nothing changes once every place is taken.
 * Returns the shop's place, or null when it has none.
 */
export async function claimEarlyOfferPlace(shopId: string, now: Date): Promise<number | null> {
  const { db } = getFirebaseAdmin();
  const shopRef = db.collection("shops").doc(shopId);
  const result = await db.runTransaction(async (tx) => {
    const [counter, shop] = await Promise.all([tx.get(COUNTER()), tx.get(shopRef)]);
    const existing = shop.get("earlyOffer.place");
    if (typeof existing === "number") return { place: existing, claimed: false };
    const taken = Number(counter.get("placesTaken") ?? 0);
    if (taken >= EARLY_REGISTRATION_OFFER.spots) return { place: null, claimed: false };
    const place = taken + 1;
    tx.set(COUNTER(), { placesTaken: place, updatedAt: now }, { merge: true });
    tx.update(shopRef, { earlyOffer: { place, awardedAt: now } });
    return { place, claimed: true };
  });
  // The storefront promo hides itself once the last place goes.
  if (result.claimed && result.place === EARLY_REGISTRATION_OFFER.spots) invalidate(TAG);
  return result.place;
}

/** Whether the offer is on and places remain, read now (uncached). */
export async function readEarlyOfferOpen(): Promise<boolean> {
  if (!EARLY_REGISTRATION_OFFER.active) return false;
  return (await placesTaken()) < EARLY_REGISTRATION_OFFER.spots;
}

/** `readEarlyOfferOpen`, cached for the storefront; refreshed when the last place goes. */
export async function isEarlyOfferOpen(): Promise<boolean> {
  "use cache";
  cacheTag(TAG);
  cacheLife("hours");
  return readEarlyOfferOpen();
}
