import { isGranted } from "@/lib/storage/consent-record";
import { currentConsent } from "@/lib/storage/cookies.client";
import { recentCategoriesItem, recentSearchesItem } from "@/lib/storage/items";
import { useRecentlyViewedStore, type RecentlyViewedItem } from "@/stores/recentlyViewed";
import { clearHistoryAction, recordHistoryAction, removeHistoryEntryAction } from "./actions";
import {
  addToHistory,
  historyKey,
  ofType,
  type HistoryEntry,
  type HistoryEvent,
  type HistoryType,
} from "./entries";

/**
 * Browser side of history: what this browser shows (local copies) and what
 * the server keeps. Nothing is recorded without personalisation consent.
 */

export const personalisationAllowed = () => isGranted(currentConsent(), "personalization");

/** The same item seen again this soon isn't sent again (reloads, re-renders). */
const RESEND_AFTER_MS = 30_000;
const lastSent = new Map<string, { params: string; at: number }>();

function send(event: HistoryEvent): void {
  const key = historyKey(event);
  const params = event.params ?? "";
  const previous = lastSent.get(key);
  const now = Date.now();
  if (previous && previous.params === params && now - previous.at < RESEND_AFTER_MS) return;
  lastSent.set(key, { params, at: now });
  void recordHistoryAction(event).catch(() => {
    // The browser copy is kept either way; the server copy is best effort.
  });
}

const searches = () => recentSearchesItem.read() ?? [];
const categories = () => recentCategoriesItem.read() ?? [];

/** Records a search or category visit here and on the server. A no-op without consent. */
export function trackHistory(event: HistoryEvent & { type: "search" | "category" }): void {
  if (!personalisationAllowed()) return;
  const now = Date.now();
  if (event.type === "search") {
    const next = ofType(addToHistory(searches(), event, now), "search");
    recentSearchesItem.write(next.map((e) => ({ ...e, type: "search" as const })));
  } else {
    const next = ofType(addToHistory(categories(), event, now), "category");
    recentCategoriesItem.write(next.map((e) => ({ ...e, type: "category" as const })));
  }
  send(event);
}

/** Records a product view here and on the server. A no-op without consent. */
export function trackProductView(item: Omit<RecentlyViewedItem, "viewedAt">): void {
  if (!personalisationAllowed()) return;
  useRecentlyViewedStore.getState().record(item);
  send({ type: "product", refId: item.productId });
}

/** Everything this browser holds, as history entries (for the merge on sign-in). */
export function localHistory(): HistoryEntry[] {
  const products = useRecentlyViewedStore.getState().items.map((item): HistoryEntry => ({
    type: "product",
    refId: item.productId,
    count: 1,
    viewedAt: item.viewedAt,
  }));
  return [...products, ...searches(), ...categories()];
}

/** Bumped by every clear, so an account copy fetched before it isn't shown after. */
let clears = 0;
export const historyVersion = () => clears;

/**
 * Shows the account's history in place of this browser's own copy, unless
 * history was cleared since `version` (when it was fetched).
 */
export function showAccountHistory(
  version: number,
  history: {
    products: readonly RecentlyViewedItem[];
    searches: readonly HistoryEntry[];
    categories: readonly HistoryEntry[];
  },
): void {
  if (version !== clears) return;
  useRecentlyViewedStore.getState().replace(history.products);
  const typed = <T extends HistoryType>(entries: readonly HistoryEntry[], type: T) =>
    ofType(entries, type).map((e) => ({ ...e, type }));
  recentSearchesItem.write(typed(history.searches, "search"));
  recentCategoriesItem.write(typed(history.categories, "category"));
}

/** Removes this browser's copy of one type of history, or all of it. */
export function clearLocalHistory(type?: HistoryType): void {
  if (!type || type === "product") useRecentlyViewedStore.getState().clear();
  if (!type || type === "search") recentSearchesItem.remove();
  if (!type || type === "category") recentCategoriesItem.remove();
  lastSent.clear();
  clears++;
}

/** Deletes history here and on the server (account and visitor id). */
export async function clearHistory(type?: HistoryType): Promise<boolean> {
  clearLocalHistory(type);
  const result = await clearHistoryAction(type ? { type } : {}).catch(() => null);
  return result?.ok ?? false;
}

/** Removes a single recent search, here and on the server. */
export function removeRecentSearch(refId: string): void {
  recentSearchesItem.write(searches().filter((e) => e.refId !== refId));
  lastSent.delete(historyKey({ type: "search", refId }));
  void removeHistoryEntryAction({ type: "search", refId }).catch(() => {
    // Gone from this browser either way; the server copy expires on its own.
  });
}
