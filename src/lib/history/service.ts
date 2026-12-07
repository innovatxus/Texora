import "server-only";
import { Timestamp, type DocumentReference } from "firebase-admin/firestore";
import { z } from "zod";
import { getProductsForIds } from "@/lib/catalog/queries";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { logger } from "@/lib/observability/logger";
import type { RecentlyViewedItem } from "@/stores/recentlyViewed";
import {
  HISTORY_MAX_AGE_MS,
  HISTORY_TOTAL_LIMIT,
  addToHistory,
  historyEntrySchema,
  historyKey,
  mergeHistory,
  ofType,
  type HistoryEntry,
  type HistoryEvent,
  type HistoryType,
} from "./entries";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";

/**
 * History in Firestore: one small document per owner, so it can't grow past
 * its caps. Guests (with personalisation consent) have one under their
 * random visitor id; signed-in shoppers have one under their account. Both
 * carry `expiresAt`, 90 days after the last visit, for a Firestore TTL policy.
 * Only the server reads or writes them (the security rules deny clients).
 */

export type HistoryOwner = { kind: "account"; uid: string } | { kind: "visitor"; vid: string };

const db = () => getFirebaseAdmin().db;

function ref(owner: HistoryOwner): DocumentReference {
  return owner.kind === "account"
    ? db().collection("users").doc(owner.uid).collection("history").doc("recent")
    : db().collection("visitorHistory").doc(owner.vid);
}

const storedSchema = z.object({ entries: z.array(z.unknown()).max(HISTORY_TOTAL_LIMIT * 2) });

/** The owner's entries; anything that no longer parses is skipped, not fatal. */
function entriesOf(data: unknown, now: number): HistoryEntry[] {
  const parsed = storedSchema.safeParse(data);
  if (!parsed.success) return [];
  const entries = parsed.data.entries.flatMap((raw) => {
    const entry = historyEntrySchema.safeParse(raw);
    return entry.success ? [entry.data] : [];
  });
  return mergeHistory([entries], { now, counts: "max" });
}

function document(entries: readonly HistoryEntry[], now: number) {
  return {
    entries,
    updatedAt: Timestamp.fromMillis(now),
    expiresAt: Timestamp.fromMillis(now + HISTORY_MAX_AGE_MS),
  };
}

export async function getHistory(owner: HistoryOwner, now = Date.now()): Promise<HistoryEntry[]> {
  const snap = await ref(owner).get();
  return snap.exists ? entriesOf(snap.data(), now) : [];
}

export async function historyExists(owner: HistoryOwner): Promise<boolean> {
  return (await ref(owner).get()).exists;
}

/** Adds one visit (moved to the front, counted, capped). */
export async function recordHistory(
  owner: HistoryOwner,
  event: HistoryEvent,
  now = Date.now(),
): Promise<void> {
  const target = ref(owner);
  await db().runTransaction(async (tx) => {
    const snap = await tx.get(target);
    const entries = snap.exists ? entriesOf(snap.data(), now) : [];
    tx.set(target, document(addToHistory(entries, event, now), now));
  });
}

/**
 * On sign-in: this browser's history and its visitor id's history join the
 * account's (one entry per item), and the visitor copy is deleted.
 */
export async function mergeIntoAccount(
  uid: string,
  vid: string | null,
  local: readonly HistoryEntry[],
  now = Date.now(),
): Promise<HistoryEntry[]> {
  const account = ref({ kind: "account", uid });
  const visitor = vid ? ref({ kind: "visitor", vid }) : null;
  return db().runTransaction(async (tx) => {
    const [accountSnap, visitorSnap] = await Promise.all([
      tx.get(account),
      visitor ? tx.get(visitor) : Promise.resolve(null),
    ]);
    // The browser and its visitor id hold copies of the same visits.
    const guest = mergeHistory(
      [local, visitorSnap?.exists ? entriesOf(visitorSnap.data(), now) : []],
      { now, counts: "max" },
    );
    const merged = mergeHistory(
      [accountSnap.exists ? entriesOf(accountSnap.data(), now) : [], guest],
      { now, counts: "sum" },
    );
    if (merged.length > 0) tx.set(account, document(merged, now));
    if (visitor && visitorSnap?.exists) tx.delete(visitor);
    return merged;
  });
}

async function removeWhere(
  owner: HistoryOwner,
  remove: (entry: HistoryEntry) => boolean,
  now: number,
): Promise<void> {
  const target = ref(owner);
  await db().runTransaction(async (tx) => {
    const snap = await tx.get(target);
    if (!snap.exists) return;
    const kept = entriesOf(snap.data(), now).filter((e) => !remove(e));
    if (kept.length === 0) tx.delete(target);
    else tx.set(target, document(kept, now));
  });
}

/** Deletes one type of history, or all of it. */
export async function clearHistory(
  owner: HistoryOwner,
  type?: HistoryType,
  now = Date.now(),
): Promise<void> {
  if (!type) await ref(owner).delete();
  else await removeWhere(owner, (e) => e.type === type, now);
}

/** Deletes a single entry (e.g. one recent search). */
export async function removeHistoryEntry(
  owner: HistoryOwner,
  item: Pick<HistoryEntry, "type" | "refId">,
  now = Date.now(),
): Promise<void> {
  await removeWhere(owner, (e) => historyKey(e) === historyKey(item), now);
}

/** History as the browser shows it: products resolved against the live catalogue. */
export interface ClientHistory {
  products: RecentlyViewedItem[];
  searches: HistoryEntry[];
  categories: HistoryEntry[];
}

export async function toClientHistory(
  entries: readonly HistoryEntry[],
  locale: Locale = DEFAULT_LOCALE,
): Promise<ClientHistory> {
  const viewed = ofType(entries, "product");
  let products: RecentlyViewedItem[] = [];
  try {
    const found = new Map(
      (
        await getProductsForIds(
          viewed.map((e) => e.refId),
          locale,
        )
      ).map((p) => [p.id, p]),
    );
    // Products no longer on sale drop out; prices are today's.
    products = viewed.flatMap((entry) => {
      const product = found.get(entry.refId);
      const image = product?.colors[0]?.image.url;
      if (!product || !image) return [];
      return [
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image,
          price: product.price,
          ...(product.compareAtPrice ? { compareAtPrice: product.compareAtPrice } : {}),
          viewedAt: entry.viewedAt,
        },
      ];
    });
  } catch (error) {
    logger.error("history.resolve_failed", { error: String(error) });
  }
  return {
    products,
    searches: ofType(entries, "search"),
    categories: ofType(entries, "category"),
  };
}
