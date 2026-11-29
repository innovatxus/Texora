import { create } from "zustand";
import { persist } from "zustand/middleware";
import { z } from "zod";
import { persistStorage } from "@/lib/storage/local";
import {
  fitFamilySchema,
  sizeTypeSchema,
  type FitFamily,
  type SizeType,
} from "@/lib/validation/common";

const savedPreferencesSchema = z.object({
  fitFamily: fitFamilySchema.nullable(),
  savedSizes: z.partialRecord(sizeTypeSchema, z.string().max(32)),
});
type SavedPreferences = z.infer<typeof savedPreferencesSchema>;

interface PreferencesState {
  fitFamily: FitFamily | null;
  savedSizes: Partial<Record<SizeType, string>>;
  set: (prefs: {
    fitFamily: FitFamily | null;
    savedSizes: Partial<Record<SizeType, string>>;
  }) => void;
  clear: () => void;
}

/**
 * A copy of the signed-in shopper's fit and sizes, so cached product pages
 * can pre-select them without a request. Refreshed from the account (and on
 * save); cleared on sign-out.
 */
export const usePreferencesStore = create<PreferencesState>()(
  persist<PreferencesState, [], [], SavedPreferences>(
    (set) => ({
      fitFamily: null,
      savedSizes: {},
      set: (prefs) => set(prefs),
      clear: () => set({ fitFamily: null, savedSizes: {} }),
    }),
    {
      name: "tx_preferences",
      version: 1,
      storage: persistStorage("preferences", savedPreferencesSchema, 1),
      partialize: ({ fitFamily, savedSizes }) => ({ fitFamily, savedSizes }),
      skipHydration: true,
    },
  ),
);
