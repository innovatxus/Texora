import { z } from "zod";

/**
 * Browsing history kept for personalisation: products viewed, searches and
 * category visits. The same entries live in the browser (guests), against
 * the anonymous visitor id and against the account (Firestore). Everything
 * here is pure, so the merge and cap rules are unit tested.
 */

export const HISTORY_TYPES = ["product", "search", "category"] as const;
export type HistoryType = (typeof HISTORY_TYPES)[number];

const DAY_MS = 24 * 60 * 60 * 1000;
/** Entries older than this are dropped wherever they are read. */
export const HISTORY_MAX_AGE_DAYS = 90;
export const HISTORY_MAX_AGE_MS = HISTORY_MAX_AGE_DAYS * DAY_MS;

/** Most entries kept per type (the most recent win). */
export const HISTORY_LIMITS: Readonly<Record<HistoryType, number>> = {
  product: 30,
  search: 10,
  category: 20,
};
export const HISTORY_TOTAL_LIMIT = Object.values(HISTORY_LIMITS).reduce((a, b) => a + b, 0);

export const historyEntrySchema = z.object({
  type: z.enum(HISTORY_TYPES),
  /** Product id, normalised search query or category path ("women/dresses"). */
  refId: z.string().min(1).max(200),
  /** How it's shown: the query as typed, or the category's name. */
  label: z.string().max(120).optional(),
  /** Searches: the filters last used, as a query string without `q`. */
  params: z.string().max(500).optional(),
  /** Times seen; orders categories by how often they're visited. */
  count: z.number().int().min(1).max(1_000_000),
  /** Last seen, in ms since the epoch. */
  viewedAt: z.number().int().nonnegative(),
});
export type HistoryEntry = z.infer<typeof historyEntrySchema>;

/** What the browser sends when something is viewed. */
export const historyEventSchema = historyEntrySchema.pick({
  type: true,
  refId: true,
  label: true,
  params: true,
});
export type HistoryEvent = z.infer<typeof historyEventSchema>;

export const historyKey = (entry: Pick<HistoryEntry, "type" | "refId">) =>
  `${entry.type}:${entry.refId}`;

/** Searches are the same however they're capitalised or spaced. */
export function searchRefId(query: string): string {
  return query.trim().replace(/\s+/g, " ").toLowerCase().slice(0, 200);
}

/** Filters from a results URL, without the query itself or the page number. */
export function searchFilterParams(params: URLSearchParams): string {
  const kept = new URLSearchParams();
  for (const [key, value] of params) {
    if (key !== "q" && key !== "page" && value) kept.append(key, value);
  }
  kept.sort();
  const out = kept.toString();
  return out.length <= 500 ? out : "";
}

export interface MergeOptions {
  now: number;
  /**
   * How counts of the same entry combine: "max" when the lists are copies of
   * the same visits (the browser and its visitor id), "sum" when they're
   * separate visits (a guest's history joining the account's).
   */
  counts: "max" | "sum";
}

/**
 * Combines history lists: one entry per item (the latest label, filters and
 * time win), expired ones dropped, newest first, capped per type.
 */
export function mergeHistory(
  lists: ReadonlyArray<readonly HistoryEntry[]>,
  { now, counts }: MergeOptions,
): HistoryEntry[] {
  const oldest = now - HISTORY_MAX_AGE_MS;
  const byKey = new Map<string, HistoryEntry>();
  for (const list of lists) {
    for (const raw of list) {
      const entry = { ...raw, viewedAt: Math.min(raw.viewedAt, now) };
      if (entry.viewedAt < oldest) continue;
      const key = historyKey(entry);
      const seen = byKey.get(key);
      if (!seen) {
        byKey.set(key, entry);
        continue;
      }
      const latest = entry.viewedAt >= seen.viewedAt ? entry : seen;
      const count = counts === "sum" ? seen.count + entry.count : Math.max(seen.count, entry.count);
      byKey.set(key, { ...latest, count: Math.min(count, 1_000_000) });
    }
  }
  const sorted = [...byKey.values()].sort((a, b) => b.viewedAt - a.viewedAt);
  const kept: Record<HistoryType, number> = { product: 0, search: 0, category: 0 };
  return sorted.filter((entry) => ++kept[entry.type] <= HISTORY_LIMITS[entry.type]);
}

/** Adds one visit: moved to the front, counted once more. */
export function addToHistory(
  entries: readonly HistoryEntry[],
  event: HistoryEvent,
  now: number,
): HistoryEntry[] {
  const previous = entries.find((e) => historyKey(e) === historyKey(event));
  const entry: HistoryEntry = {
    ...event,
    count: (previous?.count ?? 0) + 1,
    viewedAt: now,
  };
  return mergeHistory([[entry], entries.filter((e) => e !== previous)], { now, counts: "max" });
}

/** Entries of one type, newest first. */
export function ofType(entries: readonly HistoryEntry[], type: HistoryType): HistoryEntry[] {
  return entries.filter((e) => e.type === type);
}

/** Where a recent search goes: its results with the filters last used. */
export function searchHref(entry: Pick<HistoryEntry, "refId" | "label" | "params">): string {
  const params = new URLSearchParams(entry.params ?? "");
  params.delete("q");
  const rest = params.toString();
  return `/search?q=${encodeURIComponent(entry.label ?? entry.refId)}${rest ? `&${rest}` : ""}`;
}

/**
 * Category links in a personalised order: the last visited first, then the
 * most visited, then the rest as given. A link counts visits to itself and
 * to anything under it ("/women" includes "women/dresses").
 */
export function personalisedOrder(
  hrefs: readonly string[],
  entries: readonly HistoryEntry[],
): string[] {
  const visits = ofType(entries, "category");
  if (visits.length === 0) return [...hrefs];
  const pathOf = (href: string) => href.replace(/^\/+|\/+$/g, "");
  const covers = (href: string, refId: string) => {
    const path = pathOf(href);
    return path !== "" && (refId === path || refId.startsWith(`${path}/`));
  };
  const score = (href: string) => {
    let count = 0;
    let last = 0;
    for (const v of visits) {
      if (!covers(href, v.refId)) continue;
      count += v.count;
      last = Math.max(last, v.viewedAt);
    }
    return { count, last };
  };
  const scored = hrefs.map((href, index) => ({ href, index, ...score(href) }));
  const visited = scored.filter((s) => s.count > 0);
  if (visited.length === 0) return [...hrefs];
  const latest = visited.reduce((a, b) => (b.last > a.last ? b : a));
  const rest = visited
    .filter((s) => s !== latest)
    .sort((a, b) => b.count - a.count || b.last - a.last || a.index - b.index);
  const unvisited = scored.filter((s) => s.count === 0);
  return [latest, ...rest, ...unvisited].map((s) => s.href);
}
