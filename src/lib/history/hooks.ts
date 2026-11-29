"use client";

import { useEffect, useRef } from "react";
import { useConsent } from "@/lib/storage/hooks";
import type { RecentlyViewedItem } from "@/stores/recentlyViewed";
import { trackHistory, trackProductView } from "./client";
import { searchRefId } from "./entries";

/**
 * Tracking hooks for pages. Each records once per item shown and does
 * nothing without personalisation consent; granting consent while on the
 * page records what's on screen.
 */

/** A product page view, for "Recently viewed". Pass null to skip (e.g. merchant previews). */
export function useTrackView(
  view: { type: "product"; id: string; item: Omit<RecentlyViewedItem, "viewedAt"> } | null,
): void {
  const { granted } = useConsent();
  const allowed = granted("personalization");
  const item = useRef(view?.item);
  useEffect(() => {
    item.current = view?.item;
  });
  const id = view?.id;
  useEffect(() => {
    if (!allowed || !id || !item.current) return;
    trackProductView(item.current);
  }, [allowed, id]);
}

/** A search results page, with the filters in use. */
export function useTrackSearch(query: string, filters: string): void {
  const { granted } = useConsent();
  const allowed = granted("personalization");
  useEffect(() => {
    const refId = searchRefId(query);
    if (!allowed || !refId) return;
    trackHistory({
      type: "search",
      refId,
      label: query.trim().slice(0, 120),
      ...(filters ? { params: filters } : {}),
    });
  }, [allowed, query, filters]);
}

/** A category or department page, by its path ("women/dresses"). */
export function useTrackCategory(id: string, label: string): void {
  const { granted } = useConsent();
  const allowed = granted("personalization");
  useEffect(() => {
    if (!allowed || !id) return;
    trackHistory({ type: "category", refId: id.slice(0, 200), label: label.slice(0, 120) });
  }, [allowed, id, label]);
}
