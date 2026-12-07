"use client";

import { RecentlyViewed } from "@/components/pdp/RecentlyViewed";
import { chipVariants } from "@/components/primitives";
import { searchHref } from "@/lib/history/entries";
import { useConsent, useStoredItem } from "@/lib/storage/hooks";
import { recentCategoriesItem, recentSearchesItem } from "@/lib/storage/items";
import { useRecentlyViewedStore } from "@/stores/recentlyViewed";
import { Link as NextLink, useT } from "@/i18n/client";

const SHORTCUTS = 4;

/**
 * Home page "Continue where you left off": the last search (with its
 * filters), recent categories and recently viewed products. Shown only with
 * personalisation consent and some history; otherwise nothing renders and
 * the page's own rows (new arrivals, best sellers) stand in.
 */
export function ContinueBrowsing() {
  const t = useT();
  const { ready, granted } = useConsent();
  const searches = useStoredItem(recentSearchesItem);
  const categories = useStoredItem(recentCategoriesItem);
  const products = useRecentlyViewedStore((s) => s.items);
  if (!ready || !granted("personalization")) return null;

  const shortcuts = [
    ...(searches ?? []).slice(0, 1).map((entry) => ({
      key: `search:${entry.refId}`,
      href: searchHref(entry),
      label: `“${entry.label ?? entry.refId}”`,
    })),
    ...(categories ?? []).map((entry) => ({
      key: `category:${entry.refId}`,
      href: `/${entry.refId}`,
      label: entry.label ?? entry.refId,
    })),
  ].slice(0, SHORTCUTS);
  if (shortcuts.length === 0 && products.length === 0) return null;

  return (
    <RecentlyViewed
      heading={t("Continue where you left off")}
      intro={
        shortcuts.length > 0 && (
          <nav aria-label="Pick up where you left off">
            <ul className="flex flex-wrap gap-2">
              {shortcuts.map((s) => (
                <li key={s.key}>
                  <NextLink href={s.href} className={chipVariants({ selected: false })}>
                    {t(s.label)}
                  </NextLink>
                </li>
              ))}
            </ul>
          </nav>
        )
      }
    />
  );
}
