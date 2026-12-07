import { TIME_ZONE } from "@/config/locale";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatSize } from "@/components/orders/OrderParts";
import { ButtonLink, Skeleton } from "@/components/primitives";
import { ReturnForm, type ReturnFormLine } from "@/components/returns/ReturnForm";
import { listStores } from "@/lib/data/catalog-structure";
import { listReturnsForOrder } from "@/lib/data/returns";
import { getAuthorisedOrder } from "@/lib/orders/access";
import { orderAccessToken } from "@/lib/orders/token";
import { INELIGIBLE_MESSAGES, returnEligibility } from "@/lib/returns/policy";
import { getT } from "@/i18n/server";

/** Return pages are private: never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Start a return"),
    robots: { index: false, follow: false },
  };
}

const longDate: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  month: "long",
  day: "numeric",
};

async function StartReturn({ params, searchParams }: PageProps<"/[lang]/orders/[id]/return">) {
  const t = await getT();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  await connection();
  const token = typeof query.t === "string" ? query.t : null;
  const order = await getAuthorisedOrder(id, token);
  if (!order) notFound();

  const [returns, stores] = await Promise.all([listReturnsForOrder(order.id), listStores()]);
  const eligibility = returnEligibility(order, returns, new Date());
  const back = `/orders/${order.id}?t=${encodeURIComponent(orderAccessToken(order.id))}`;

  if (!eligibility.eligible) {
    return (
      <div className="container-page max-w-2xl pt-10 pb-24">
        <h1 className="font-display text-5xl">{t("Start a return")}</h1>
        <p className="mt-4 text-lg text-ink-soft">{INELIGIBLE_MESSAGES[eligibility.reason]}</p>
        <ButtonLink href={back} variant="secondary" className="mt-8">
          {t("Back to your order")}
        </ButtonLink>
      </div>
    );
  }

  const lines: ReturnFormLine[] = order.lines.map((line) => {
    const status = eligibility.lines.find((l) => l.sku === line.sku);
    return {
      sku: line.sku,
      name: line.name,
      detail: t("{colorName} · Size {value2} · Qty {quantity}", {
        colorName: line.colorName,
        value2: formatSize(line.size),
        quantity: line.quantity,
      }),
      imageUrl: line.imageUrl,
      available: status?.available ?? 0,
      ...(status?.blockedBy ? { blockedBy: status.blockedBy } : {}),
      quantity: line.quantity,
      lineTotal: line.lineTotal,
    };
  });

  return (
    <div className="container-page pt-10 pb-24">
      <p className="text-label text-ink-subtle">{t("Order {number}", { number: order.number })}</p>
      <h1 className="mt-3 font-display text-5xl">{t("Start a return")}</h1>
      <p className="mt-4 text-ink-soft">
        {t("Free returns until")} {t.date(eligibility.deadline, longDate)}
        {t(". Items must be unworn, with their tags.")}
      </p>
      <div className="mt-10">
        <ReturnForm
          orderId={order.id}
          token={token}
          lines={lines}
          stores={stores
            .filter((s) => s.status === "open" && s.services.includes("returns"))
            .map((s) => ({
              id: s.id,
              name: s.name,
              address: `${s.address.line1}, ${s.address.city}`,
            }))}
        />
      </div>
    </div>
  );
}

/** Start a return for an order, streamed because access depends on the signed link. */
export default function Page(props: PageProps<"/[lang]/orders/[id]/return">) {
  return (
    <Suspense
      fallback={
        <div className="container-page pt-10 pb-24">
          <Skeleton className="h-12 w-80" />
          <Skeleton className="mt-10 h-96" />
        </div>
      }
    >
      <StartReturn {...props} />
    </Suspense>
  );
}
