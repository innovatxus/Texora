import { TIME_ZONE } from "@/config/locale";
import type { Metadata } from "next";
import { listReturnsForUser } from "@/lib/account/account-service";
import { getSession } from "@/lib/auth/session";
import { RETURN_STATUS_LABELS } from "@/lib/returns/policy";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Returns") };
}

const dateFormat: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  month: "long",
  day: "numeric",
  year: "numeric",
};

/** Returns started from this account, with their status and refund. */
export default async function Page() {
  const t = await getT();
  const session = await getSession();
  if (!session) return null;
  const returns = await listReturnsForUser(session.uid);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl">{t("Returns")}</h1>
      <p className="max-w-prose text-ink-soft">
        {t("To start a return, open the order and choose")} <strong>{t("Start a return")}</strong>
        {t(". You have 30 days from delivery.")}
      </p>
      {returns.length === 0 ? (
        <div className="flex flex-col items-start gap-4 bg-surface p-6">
          <p>{t("You haven't started any returns.")}</p>
          <NextLink href="/account/orders" className="text-sm underline underline-offset-4">
            {t("Go to your orders")}
          </NextLink>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {returns.map((r) => (
            <li key={r.id} className="bg-surface p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <p className="font-medium">
                  {t("Return")} {r.number}
                  <span className="ms-3 text-sm font-normal text-ink-soft">
                    {t("Started {createdAt}", { createdAt: t.date(r.createdAt, dateFormat) })}
                  </span>
                </p>
                <p className="text-sm">{t(RETURN_STATUS_LABELS[r.status])}</p>
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {t("{quantity} item(s) · estimated refund", {
                  quantity: r.lines.reduce((n, l) => n + l.quantity, 0),
                })}{" "}
                {t.money(r.refundEstimate)}
              </p>
              <NextLink
                href={`/orders/${r.orderId}/returns/${r.id}`}
                className="mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4"
              >
                {t("View return")}
                <span className="sr-only"> {r.number}</span>
              </NextLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
