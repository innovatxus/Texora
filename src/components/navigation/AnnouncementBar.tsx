"use client";

import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "@/components/icons";
import type { Announcement } from "@/config/announcements";
import { useNow } from "@/lib/browser/hooks";
import { useStoredItem } from "@/lib/storage/hooks";
import { announcementsDismissedItem } from "@/lib/storage/items";
import { cn } from "@/lib/utils/cn";
import { Link as NextLink, useT } from "@/i18n/client";

const ROTATE_MS = 6000;

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}

/**
 * Rotating promo messages. Auto-rotation pauses on hover and focus and is
 * not announced (WAI carousel pattern); manual controls are.
 */
export function AnnouncementBar({ announcements }: { announcements: readonly Announcement[] }) {
  const t = useT();
  const now = useNow(30_000);
  const dismissed = useStoredItem(announcementsDismissedItem) === "1";
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userNavigated, setUserNavigated] = useState(false);

  const active = announcements.filter(
    (a) => !a.endsAt || now === null || Date.parse(a.endsAt) > now,
  );
  const count = active.length;

  useEffect(() => {
    if (paused || count < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  if (dismissed || count === 0) return null;
  const current = active[index % count];
  if (!current) return null;

  const go = (delta: number) => {
    setUserNavigated(true);
    setIndex((i) => (i + delta + count) % count);
  };

  return (
    <section
      aria-label={t("Promotions")}
      aria-roledescription="carousel"
      className="relative bg-ink text-canvas print:hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container-page flex h-10 items-center justify-center gap-2 pe-12 sm:pe-14">
        {count > 1 && (
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t("Previous message")}
            className="hidden size-8 items-center justify-center sm:inline-flex"
          >
            <ChevronLeftIcon />
          </button>
        )}
        <p
          aria-live={userNavigated ? "polite" : "off"}
          className="min-w-0 flex-1 truncate text-center text-xs sm:flex-none"
        >
          <span>{t(current.message)}</span>
          {current.endsAt && now !== null && (
            <span className="ms-2 tabular-nums">
              {t("· Ends in {now}", { now: formatRemaining(Date.parse(current.endsAt) - now) })}
            </span>
          )}
          {current.link && (
            <NextLink href={current.link.href} className="ms-3 underline underline-offset-4">
              {t(current.link.label)}
            </NextLink>
          )}
        </p>
        {count > 1 && (
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t("Next message")}
            className="hidden size-8 items-center justify-center sm:inline-flex"
          >
            <ChevronRightIcon />
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label={t("Dismiss promotions")}
        onClick={() => announcementsDismissedItem.write("1")}
        className={cn(
          "absolute end-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center",
        )}
      >
        <CloseIcon />
      </button>
    </section>
  );
}
