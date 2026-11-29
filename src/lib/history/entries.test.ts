import {
  HISTORY_LIMITS,
  HISTORY_MAX_AGE_MS,
  addToHistory,
  mergeHistory,
  personalisedOrder,
  searchFilterParams,
  searchHref,
  searchRefId,
  type HistoryEntry,
} from "./entries";

const NOW = 1_800_000_000_000;
const entry = (over: Partial<HistoryEntry> = {}): HistoryEntry => ({
  type: "product",
  refId: "p1",
  count: 1,
  viewedAt: NOW - 1_000,
  ...over,
});

describe("history entries", () => {
  it("moves a repeated item to the front and counts it", () => {
    const before = [entry({ refId: "p2", viewedAt: NOW - 10 }), entry({ refId: "p1" })];
    const after = addToHistory(before, { type: "product", refId: "p1" }, NOW);
    expect(after.map((e) => e.refId)).toEqual(["p1", "p2"]);
    expect(after[0]).toMatchObject({ count: 2, viewedAt: NOW });
  });

  it("keeps one entry per item, with the latest label and filters", () => {
    const merged = mergeHistory(
      [
        [entry({ type: "search", refId: "linen", params: "size=M", viewedAt: NOW - 5 })],
        [entry({ type: "search", refId: "linen", params: "", viewedAt: NOW - 50, count: 3 })],
      ],
      { now: NOW, counts: "max" },
    );
    expect(merged).toEqual([
      entry({ type: "search", refId: "linen", params: "size=M", viewedAt: NOW - 5, count: 3 }),
    ]);
  });

  it("adds counts when separate histories join, takes the larger for copies", () => {
    const a = [entry({ count: 2 })];
    const b = [entry({ count: 3 })];
    expect(mergeHistory([a, b], { now: NOW, counts: "sum" })[0]?.count).toBe(5);
    expect(mergeHistory([a, b], { now: NOW, counts: "max" })[0]?.count).toBe(3);
  });

  it("drops entries past the history lifetime and clamps future times", () => {
    const merged = mergeHistory(
      [
        [
          entry({ refId: "old", viewedAt: NOW - HISTORY_MAX_AGE_MS - 1 }),
          entry({ refId: "future", viewedAt: NOW + 60_000 }),
        ],
      ],
      { now: NOW, counts: "max" },
    );
    expect(merged).toEqual([entry({ refId: "future", viewedAt: NOW })]);
  });

  it("caps each type separately, keeping the most recent", () => {
    const many = Array.from({ length: 40 }, (_, i) =>
      entry({ type: "search", refId: `q${i}`, viewedAt: NOW - i }),
    );
    const merged = mergeHistory([many, [entry()]], { now: NOW, counts: "max" });
    const searches = merged.filter((e) => e.type === "search");
    expect(searches).toHaveLength(HISTORY_LIMITS.search);
    expect(searches[0]?.refId).toBe("q0");
    expect(merged.some((e) => e.type === "product")).toBe(true);
  });

  it("normalises searches and keeps only their filters", () => {
    expect(searchRefId("  Linen   SHIRT ")).toBe("linen shirt");
    expect(searchFilterParams(new URLSearchParams("q=linen&page=2&size=M&color=black"))).toBe(
      "color=black&size=M",
    );
    expect(searchHref({ refId: "linen", label: "Linen", params: "size=M" })).toBe(
      "/search?q=Linen&size=M",
    );
    expect(searchHref({ refId: "linen" })).toBe("/search?q=linen");
  });
});

describe("personalised category order", () => {
  const tiles = ["/women/dresses", "/women/knitwear", "/men", "/women/coats"];
  const visit = (refId: string, count: number, ago: number) =>
    entry({ type: "category", refId, count, viewedAt: NOW - ago });

  it("keeps the given order without visits", () => {
    expect(personalisedOrder(tiles, [])).toEqual(tiles);
    expect(personalisedOrder(tiles, [visit("women/shoes", 3, 1)])).toEqual(tiles);
  });

  it("puts the last visited first, then the most visited, then the rest", () => {
    const order = personalisedOrder(tiles, [
      visit("women/coats", 1, 10),
      visit("women/knitwear", 9, 500),
      visit("men/shirts", 2, 300),
    ]);
    expect(order).toEqual(["/women/coats", "/women/knitwear", "/men", "/women/dresses"]);
  });
});
