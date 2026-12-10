import { z } from "zod";
import { HISTORY_LIMITS, historyEntrySchema, searchRefId } from "@/lib/history/entries";
import { storedFamily, storedItem } from "./local";

/**
 * Typed handles for the registered single-value keys. Persisted stores
 * (bag, wishlist, checkout, preferences, recently viewed) use
 * `persistStorage` in their own modules.
 */

/** Timestamps were written as strings before the registry. */
const timestamp = {
  schema: z.number().int().nonnegative(),
  version: 2,
  migrate: (data: unknown) => (typeof data === "string" ? Number(data) : data),
};

export const syncedAccountItem = storedItem("syncedAccount", {
  schema: z.string().min(1).max(128),
  version: 1,
});

export const HELPFUL_VOTES_LIMIT = 500;
export const helpfulVotesItem = storedItem("helpfulVotes", {
  schema: z.array(z.string().max(128)).max(HELPFUL_VOTES_LIMIT),
  version: 1,
});

/** One per order or gift card purchase. */
export const paymentLinkItem = storedFamily("paymentLink", {
  schema: z.string().max(2_000),
  version: 1,
});

export const announcementsDismissedItem = storedItem("announcementsDismissed", {
  schema: z.literal("1"),
  version: 1,
});

export const merchantPromoSeenItem = storedItem("merchantPromoSeen", timestamp);

export const signupSeenItem = storedItem("signupSeen", timestamp);

export const installTipSeenItem = storedItem("installTipSeen", timestamp);

export const GRID_DESKTOP_OPTIONS = ["2", "3", "4"] as const;
export const GRID_MOBILE_OPTIONS = ["1", "2"] as const;
export const gridDesktopItem = storedItem("gridDesktop", {
  schema: z.enum(GRID_DESKTOP_OPTIONS),
  version: 1,
});
export const gridMobileItem = storedItem("gridMobile", {
  schema: z.enum(GRID_MOBILE_OPTIONS),
  version: 1,
});

/** Searches, newest first, with the filters last used (version 1 held only the words). */
export const recentSearchesItem = storedItem("recentSearches", {
  schema: z
    .array(historyEntrySchema.extend({ type: z.literal("search") }))
    .max(HISTORY_LIMITS.search),
  version: 2,
  migrate: (data: unknown) =>
    Array.isArray(data)
      ? data
          .filter((q): q is string => typeof q === "string" && searchRefId(q) !== "")
          .map((q) => ({
            type: "search",
            refId: searchRefId(q),
            label: q.slice(0, 120),
            count: 1,
            viewedAt: Date.now(),
          }))
      : data,
});

/** Category visits, for ordering category links by what's visited most. */
export const recentCategoriesItem = storedItem("recentCategories", {
  schema: z
    .array(historyEntrySchema.extend({ type: z.literal("category") }))
    .max(HISTORY_LIMITS.category),
  version: 1,
});

/** One per event key, for this tab. */
export const trackedEventItem = storedFamily("trackedEvents", {
  schema: z.literal("1"),
  version: 1,
});
