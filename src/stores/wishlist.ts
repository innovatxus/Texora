import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { z } from "zod";
import { persistStorage } from "@/lib/storage/local";

export interface WishlistEntry {
  productId: string;
  color?: string;
  /** Price when saved, for the price-drop indicator. */
  priceAtAdd: number;
  addedAt: number;
}

const savedWishlistSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(128),
        color: z.string().max(64).optional(),
        priceAtAdd: z.number().nonnegative(),
        addedAt: z.number(),
      }),
    )
    .max(500),
});
type SavedWishlist = z.infer<typeof savedWishlistSchema>;

interface WishlistState {
  items: WishlistEntry[];
  toggle: (entry: Omit<WishlistEntry, "addedAt">) => boolean;
  remove: (productId: string) => void;
}

/**
 * Wishlist in localStorage. For signed-in shoppers it mirrors the account's
 * list (AccountSync merges on sign-in and saves each change).
 */
export const useWishlistStore = create<WishlistState>()(
  persist<WishlistState, [], [], SavedWishlist>(
    (set, get) => ({
      items: [],
      toggle: (entry) => {
        const exists = get().items.some((i) => i.productId === entry.productId);
        set((state) => ({
          items: exists
            ? state.items.filter((i) => i.productId !== entry.productId)
            : [{ ...entry, addedAt: Date.now() }, ...state.items],
        }));
        return !exists;
      },
      remove: (productId) =>
        set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),
    }),
    {
      name: "tx_wishlist",
      version: 1,
      storage: persistStorage("wishlist", savedWishlistSchema, 1),
      partialize: ({ items }) => ({ items }),
      skipHydration: true,
    },
  ),
);

const subscribeHydration = (onChange: () => void) =>
  useWishlistStore.persist.onFinishHydration(onChange);

/** False until the persisted wishlist has loaded, so pages never flash "empty". */
export function useWishlistHydrated(): boolean {
  return useSyncExternalStore(
    subscribeHydration,
    () => useWishlistStore.persist.hasHydrated(),
    () => false,
  );
}
