"use client";

import { useTrackCategory, useTrackSearch } from "@/lib/history/hooks";

/** Records a search results page in the shopper's history (with consent). */
export function TrackSearch({ query, filters }: { query: string; filters: string }) {
  useTrackSearch(query, filters);
  return null;
}

/** Records a category or department visit in the shopper's history (with consent). */
export function TrackCategory({ id, label }: { id: string; label: string }) {
  useTrackCategory(id, label);
  return null;
}
