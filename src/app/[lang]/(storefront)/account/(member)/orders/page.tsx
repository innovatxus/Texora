import { TIME_ZONE } from "@/config/locale";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/primitives";
import { getSession } from "@/lib/auth/session";
import { listOrdersForUser } from "@/lib/data/orders";
import { STATUS_LABELS } from "@/lib/orders/tracking";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Orders") };
}

const dateFormat: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  month: "long",
  day: "numeric",
  year: "numeric",
};

/** Every order placed while signed in, newest first. */
export default async function Page({ searchParams }: PageProps<"/[lang]/account/orders">) {
  const t = await getT();
  const session = await getSession();
  if (!session) return null;
  const { cursor } = await searchParams;
  const page = await listOrdersForUser(session.uid, {
    limit: 10,
    cursor: typeof cursor === "string" ? cursor : null,
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl">{t("Orders")}</h1>
      {page.items.length === 0 && !cursor ? (
        <div className="flex flex-col items-start gap-4 bg-surface p-6">
          <p>
            {t("You haven't placed an order yet. Orders you place while signed in appear here.")}
          </p>
          <p className="text-sm text-ink-soft">
            {t("Checked out as a guest?")}{" "}
            <NextLink href="/orders/lookup" className="underline underline-offset-4">
              {t("Find a guest order")}
            </NextLink>
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {page.items.map((o) => {
            const items = o.lines.reduce((n, l) => n + l.quantity, 0);
            return (
              <li key={o.id} className="bg-surface p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                  <p className="font-medium">
                    {t("Order")} {o.number}
                    <span className="ms-3 text-sm font-normal text-ink-soft">
                      {t.date(o.placedAt, dateFormat)}
                    </span>
                  </p>
                  <p className="tabular-nums">{t.money(o.totals.total)}</p>
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  {t(STATUS_LABELS[o.status])} · {t.plural(items, "{count} item", "{count} items")}:{" "}
                  {o.lines
                    .slice(0, 3)
                    .map((l) => l.name)
                    .join(", ")}
                  {o.lines.length > 3 ? "…" : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-6 text-sm">
                  <NextLink
                    href={`/orders/${o.id}`}
                    className="inline-flex min-h-11 items-center underline underline-offset-4"
                  >
                    {t("View order")}
                    <span className="sr-only"> {o.number}</span>
                  </NextLink>
                  <NextLink
                    href={`/orders/${o.id}/invoice`}
                    className="inline-flex min-h-11 items-center underline underline-offset-4"
                  >
                    {t("Invoice")}
                    <span className="sr-only"> {t("for {number}", { number: o.number })}</span>
                  </NextLink>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {page.nextCursor && (
        <ButtonLink
          href={`/account/orders?cursor=${encodeURIComponent(page.nextCursor)}`}
          variant="secondary"
          className="self-center"
        >
          {t("Older orders")}
        </ButtonLink>
      )}
    </div>
  );
}
