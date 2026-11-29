import { create } from "zustand";
import { persist } from "zustand/middleware";
import { z } from "zod";
import { HISTORY_MAX_AGE_MS } from "@/lib/history/entries";
import { persistStorage } from "@/lib/storage/local";

export interface RecentlyViewedItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  compareAtPrice?: number;
  /** When it was last viewed (ms since the epoch). */
  viewedAt: number;
}

const LIMIT = 12;
const VERSION = 2;

const itemSchema = z.object({
  productId: z.string().min(1).max(128),
  slug: z.string().max(200),
  name: z.string().max(300),
  image: z.string().max(1_000),
  price: z.number().nonnegative(),
  compareAtPrice: z.number().nonnegative().optional(),
  viewedAt: z.number().int().nonnegative(),
});

const savedRecentlyViewedSchema = z.object({ items: z.array(itemSchema).max(LIMIT) });
type SavedRecentlyViewed = z.infer<typeof savedRecentlyViewedSchema>;

/** Newest first, nothing older than the history lifetime. */
function fresh(items: readonly RecentlyViewedItem[], now = Date.now()): RecentlyViewedItem[] {
  return items
    .filter((i) => now - i.viewedAt <= HISTORY_MAX_AGE_MS)
    .sort((a, b) => b.viewedAt - a.viewedAt)
    .slice(0, LIMIT);
}

interface RecentlyViewedState {
  items: RecentlyViewedItem[];
  record: (item: Omit<RecentlyViewedItem, "viewedAt">) => void;
  /** Replaces the list, e.g. with the signed-in account's history. */
  replace: (items: readonly RecentlyViewedItem[]) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

/** Most recent first, de-duplicated, capped; only kept with personalisation consent. */
export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist<RecentlyViewedState, [], [], SavedRecentlyViewed>(
    (set) => ({
      items: [],
      record: (item) =>
        set((state) => ({
          items: fresh([
            { ...item, viewedAt: Date.now() },
            ...state.items.filter((i) => i.productId !== item.productId),
          ]),
        })),
      replace: (items) => set({ items: fresh(items) }),
      remove: (productId) =>
        set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "tx_recently_viewed",
      version: VERSION,
      storage: persistStorage("recentlyViewed", savedRecentlyViewedSchema, VERSION),
      partialize: ({ items }) => ({ items }),
      // Version 1 had no view times: they count from now.
      migrate: (persisted) => {
        const now = Date.now();
        const raw =
          persisted && typeof persisted === "object" && "items" in persisted ? persisted.items : [];
        const items = (Array.isArray(raw) ? raw : []).flatMap((item: unknown) => {
          const parsed = itemSchema.safeParse({
            viewedAt: now,
            ...(item && typeof item === "object" ? item : {}),
          });
          return parsed.success ? [parsed.data] : [];
        });
        return { items: fresh(items, now) };
      },
      merge: (persisted, current) => ({
        ...current,
        items: fresh((persisted as SavedRecentlyViewed | undefined)?.items ?? []),
      }),
      skipHydration: true,
    },
  ),
);
