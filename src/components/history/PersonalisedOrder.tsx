"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { personalisedOrder } from "@/lib/history/entries";
import { useConsent, useStoredItem } from "@/lib/storage/hooks";
import { recentCategoriesItem } from "@/lib/storage/items";

/**
 * A list of category links, re-ordered for the shopper (last visited first,
 * then most visited) with personalisation consent; in the order given
 * otherwise. The new order is applied only while the list is off screen,
 * so nothing moves under the shopper's eyes (and no layout shift is seen).
 */
export function PersonalisedOrder({
  items,
  className,
}: {
  /** Keyed by link (e.g. "/women/dresses"). */
  items: ReadonlyArray<{ href: string; node: ReactNode }>;
  className?: string;
}) {
  const { granted } = useConsent();
  const visits = useStoredItem(recentCategoriesItem);
  const allowed = granted("personalization");
  const hrefs = items.map((i) => i.href).join("\n");
  const wanted = useMemo(() => {
    const list = hrefs.split("\n");
    return allowed && visits ? personalisedOrder(list, visits) : list;
  }, [allowed, visits, hrefs]);

  const [shown, setShown] = useState<readonly string[] | null>(null);
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) setShown(wanted);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [wanted]);

  const byHref = new Map(items.map((i) => [i.href, i.node]));
  const order =
    shown && shown.length === items.length && shown.every((h) => byHref.has(h))
      ? shown
      : items.map((i) => i.href);
  return (
    <ul ref={ref} className={className}>
      {order.map((href) => (
        <Fragment key={href}>{byHref.get(href)}</Fragment>
      ))}
    </ul>
  );
}
