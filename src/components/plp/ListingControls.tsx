"use client";

import { type ReactNode } from "react";
import { Select } from "@/components/primitives";
import { useStoredItem } from "@/lib/storage/hooks";
import {
  GRID_DESKTOP_OPTIONS as DESKTOP_OPTIONS,
  GRID_MOBILE_OPTIONS as MOBILE_OPTIONS,
  gridDesktopItem,
  gridMobileItem,
} from "@/lib/storage/items";
import { SORTS, type ListingFilters, type SortKey } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils/cn";
import { useListingNavigation } from "./useListingNavigation";
import { useT } from "@/i18n/client";

/** Sort order selector for product listings. */
export function SortMenu({
  filters,
  sort,
  basePath,
  extraParams,
  defaultSort,
  relevanceLabel,
}: {
  filters: ListingFilters;
  sort: SortKey;
  basePath: string;
  extraParams?: Record<string, string>;
  /** The listing's default sort, omitted from URLs. */
  defaultSort?: SortKey;
  /** On search, "featured" means relevance. */
  relevanceLabel?: string;
}) {
  const t = useT();
  const { navigate } = useListingNavigation(basePath, extraParams, defaultSort);
  const options = Object.entries(SORTS).map(([value, label]) => ({
    value,
    label: value === "featured" && relevanceLabel ? relevanceLabel : label,
  }));
  return (
    <Select
      label={t("Sort by")}
      hideLabel
      size="md"
      options={options}
      value={sort}
      onChange={(e) => navigate(filters, e.target.value as SortKey)}
      className="w-40 sm:w-48"
    />
  );
}

function useDensity() {
  return {
    desktop: useStoredItem(gridDesktopItem) ?? "4",
    mobile: useStoredItem(gridMobileItem) ?? "2",
  };
}

/** Columns per row, remembered per device class. */
export function DensityToggle() {
  const t = useT();
  const { desktop, mobile } = useDensity();
  const button = (active: boolean, extra: string) =>
    cn(
      "flex h-10 min-w-10 items-center justify-center border px-2 text-xs tabular-nums transition-colors duration-fast",
      active ? "border-ink bg-ink text-surface" : "border-ink-subtle hover:border-ink",
      extra,
    );
  return (
    <div role="group" aria-label={t("Products per row")} className="flex gap-1">
      {MOBILE_OPTIONS.map((n) => (
        <button
          key={`m${n}`}
          type="button"
          aria-pressed={mobile === n}
          onClick={() => gridMobileItem.write(n)}
          className={button(mobile === n, "lg:hidden")}
        >
          {n}
        </button>
      ))}
      {DESKTOP_OPTIONS.map((n) => (
        <button
          key={`d${n}`}
          type="button"
          aria-pressed={desktop === n}
          onClick={() => gridDesktopItem.write(n)}
          className={button(desktop === n, "hidden lg:flex")}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

const DESKTOP_CLASS: Record<string, string> = {
  "2": "lg:grid-cols-2",
  "3": "lg:grid-cols-3",
  "4": "lg:grid-cols-4",
};
const MOBILE_CLASS: Record<string, string> = { "1": "grid-cols-1", "2": "grid-cols-2" };

/** The grid itself; children are server-rendered cards and tiles. */
export function DensityGrid({ children }: { children: ReactNode }) {
  const { desktop, mobile } = useDensity();
  return (
    <ul
      className={cn(
        "grid gap-x-4 gap-y-10 md:grid-cols-3",
        MOBILE_CLASS[mobile],
        DESKTOP_CLASS[desktop],
      )}
    >
      {children}
    </ul>
  );
}
