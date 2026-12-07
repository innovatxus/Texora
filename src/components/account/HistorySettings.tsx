"use client";

import { useState } from "react";
import { FormMessage } from "@/components/merchant/forms/ErrorSummary";
import { Button } from "@/components/primitives";
import { TIME_ZONE } from "@/config/locale";
import { ALL_DENIED } from "@/lib/consent";
import { clearHistory } from "@/lib/history/client";
import { HISTORY_MAX_AGE_DAYS, searchHref, type HistoryType } from "@/lib/history/entries";
import type { ClientHistory } from "@/lib/history/service";
import { useConsent } from "@/lib/storage/hooks";
import { pickChoices } from "@/lib/storage/consent-record";
import { saveConsent } from "@/lib/storage/save-consent";
import { Link as NextLink, useRouter, useT } from "@/i18n/client";

const dateFormat: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
};

function HistoryList({
  id,
  title,
  empty,
  items,
  onClear,
  pending,
}: {
  id: string;
  title: string;
  empty: string;
  items: ReadonlyArray<{ key: string; href: string; label: string; at: number }>;
  onClear: () => void;
  pending: boolean;
}) {
  const t = useT();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 border-t border-line pt-5">
      <div className="flex items-center justify-between gap-4">
        <h3 id={id} className="text-sm font-medium">
          {title} <span className="text-ink-subtle">({items.length})</span>
        </h3>
        {items.length > 0 && (
          <Button variant="tertiary" size="sm" onClick={onClear} loading={pending}>
            {t("Clear")}
            <span className="sr-only"> {title.toLowerCase()}</span>
          </Button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-ink-soft">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.key} className="flex items-baseline justify-between gap-4 text-sm">
              <NextLink href={item.href} className="min-w-0 truncate hover:underline">
                {t(item.label)}
              </NextLink>
              <time
                dateTime={new Date(item.at).toISOString()}
                className="shrink-0 text-ink-subtle tabular-nums"
              >
                {t.date(item.at, dateFormat)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * "Your data & history": what's kept for personalisation, with controls to
 * clear each kind, clear everything and switch personalisation off or on.
 */
export function HistorySettings({ history }: { history: ClientHistory }) {
  const t = useT();
  const router = useRouter();
  const { ready, record, granted } = useConsent();
  const on = granted("personalization");
  const [pending, setPending] = useState<HistoryType | "all" | "toggle" | null>(null);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const clear = async (type?: HistoryType) => {
    setPending(type ?? "all");
    setStatus(null);
    const ok = await clearHistory(type);
    setPending(null);
    setStatus(
      ok
        ? { tone: "success", text: type ? t("Cleared.") : t("All your history has been deleted.") }
        : { tone: "error", text: t("We couldn't clear your history. Please try again.") },
    );
    router.refresh();
  };

  const toggle = () => {
    setPending("toggle");
    setStatus(null);
    saveConsent({ ...pickChoices(record ?? ALL_DENIED), personalization: !on }, "preferences");
    setPending(null);
    setStatus({
      tone: "success",
      text: on
        ? t("Personalisation is off, and your history has been deleted.")
        : t("Personalisation is on."),
    });
    router.refresh();
  };

  const lists: Array<{
    type: HistoryType;
    title: string;
    empty: string;
    items: Parameters<typeof HistoryList>[0]["items"];
  }> = [
    {
      type: "product",
      title: t("Products you've viewed"),
      empty: t("No products yet."),
      items: history.products.map((p) => ({
        key: p.productId,
        href: `/product/${p.slug}`,
        label: p.name,
        at: p.viewedAt,
      })),
    },
    {
      type: "search",
      title: t("Searches"),
      empty: t("No searches yet."),
      items: history.searches.map((s) => ({
        key: s.refId,
        href: searchHref(s),
        label: s.label ?? s.refId,
        at: s.viewedAt,
      })),
    },
    {
      type: "category",
      title: t("Categories you've visited"),
      empty: t("No categories yet."),
      items: history.categories.map((c) => ({
        key: c.refId,
        href: `/${c.refId}`,
        label: c.label ?? c.refId,
        at: c.viewedAt,
      })),
    },
  ];
  const total = lists.reduce((n, l) => n + l.items.length, 0);

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-sm text-ink-soft">
          {t(
            "With personalisation on, we keep the products you view, your searches and the categories you visit for",
          )}{" "}
          {HISTORY_MAX_AGE_DAYS}{" "}
          {t(
            "days, to show you recently viewed items and the categories you like first. It's kept with your account and never shared.",
          )}
        </p>
        <p className="text-sm">
          {t("Personalisation is")}{" "}
          <strong className="font-medium">{ready ? (on ? t("on") : t("off")) : "…"}</strong>.
        </p>
        <Button
          variant="secondary"
          className="self-start"
          onClick={toggle}
          disabled={!ready}
          loading={pending === "toggle"}
        >
          {on ? t("Turn personalisation off") : t("Turn personalisation on")}
        </Button>
      </div>

      {lists.map((list) => (
        <HistoryList
          key={list.type}
          id={`history-${list.type}`}
          title={t(list.title)}
          empty={list.empty}
          items={list.items}
          pending={pending === list.type}
          onClear={() => void clear(list.type)}
        />
      ))}

      {status && <FormMessage tone={status.tone}>{status.text}</FormMessage>}
      {total > 0 && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => void clear()}
          loading={pending === "all"}
        >
          {t("Clear all history")}
        </Button>
      )}
    </div>
  );
}
