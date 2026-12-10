import type { ReactNode } from "react";
import { PERIODS, type Period } from "@/lib/analytics/core";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/utils/cn";

/** 7, 30 or 90 days, as links so the choice is in the address and shareable. */
export async function PeriodTabs({ base, days }: { base: string; days: Period }) {
  const t = await getT();
  return (
    <nav aria-label={t("Period")} className="flex gap-1">
      {PERIODS.map((p) => (
        <NextLink
          key={p}
          href={`${base}?days=${p}`}
          aria-current={p === days ? "page" : undefined}
          className={cn(
            "flex min-h-10 items-center border px-3 text-sm tabular-nums",
            p === days ? "border-ink bg-ink text-surface" : "border-line-strong hover:border-ink",
          )}
        >
          {t("{days} days", { days: p })}
        </NextLink>
      ))}
    </nav>
  );
}

/** "+12% vs previous 30 days", coloured by direction; nothing without a base. */
export async function Delta({
  value,
  days,
  goodWhenUp = true,
}: {
  value: number | null;
  days: number;
  goodWhenUp?: boolean;
}) {
  const t = await getT();
  if (value === null)
    return <span className="text-ink-subtle">{t("No earlier sales to compare")}</span>;
  const pct = Math.round(value * 100);
  const good = pct === 0 ? null : pct > 0 === goodWhenUp;
  return (
    <span
      className={cn(
        good === true && "text-success",
        good === false && "text-sale",
        good === null && "text-ink-subtle",
      )}
    >
      {t("{change} vs previous {days} days", {
        change: `${pct > 0 ? "+" : ""}${t.number(pct)}%`,
        days,
      })}
    </span>
  );
}

/** A figure with its label and an optional line under it. */
export function Figure({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 border border-line bg-surface p-4">
      <dt className="text-label text-ink-subtle">{label}</dt>
      <dd className="font-display text-3xl tabular-nums">{value}</dd>
      {hint && <dd className="text-xs">{hint}</dd>}
    </div>
  );
}

/** A titled block. */
export function Block({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-3 border border-line bg-surface p-4 md:p-5",
        className,
      )}
    >
      <div>
        <h3 className="text-label">{title}</h3>
        {description && <p className="mt-1 text-xs text-ink-soft">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/**
 * Horizontal share bars as a list: the label, the bar and the value are all
 * text, so the breakdown reads the same without seeing the bars.
 */
export async function ShareBars({
  rows,
  empty,
}: {
  rows: ReadonlyArray<{ key: string; label: string; share: number; value?: string }>;
  empty: string;
}) {
  const t = await getT();
  if (rows.length === 0) return <p className="text-sm text-ink-soft">{empty}</p>;
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((row) => (
        <li key={row.key} className="flex flex-col gap-1 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{row.label}</span>
            <span className="shrink-0 text-ink-soft tabular-nums">
              {row.value ? `${row.value} · ` : ""}
              {t.number(Math.round(row.share * 100))}%
            </span>
          </div>
          <div aria-hidden className="h-1.5 bg-surface-muted">
            <div
              className="h-full bg-ink"
              style={{ width: `${Math.max(2, Math.round(row.share * 100))}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
