import { TIME_ZONE } from "@/config/locale";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReturnIcon, TruckIcon } from "@/components/icons";
import {
  AddressBlock,
  OrderLineList,
  OrderTotals,
  TrackingTimeline,
} from "@/components/orders/OrderParts";
import { ReorderButton } from "@/components/orders/ReorderButton";
import { Badge, ButtonLink, Link, Skeleton } from "@/components/primitives";
import { listReturnsForOrder } from "@/lib/data/returns";
import { getAuthorisedOrder } from "@/lib/orders/access";
import { orderAccessToken } from "@/lib/orders/token";
import { isTrackable, STATUS_LABELS, trackingTimeline } from "@/lib/orders/tracking";
import { merchantOrderView, SHOPPER_STAGE_LABELS } from "@/lib/merchant/orders";
import { INELIGIBLE_MESSAGES, RETURN_STATUS_LABELS, returnEligibility } from "@/lib/returns/policy";
import { Link as NextLink } from "@/i18n/client";
import { DATE_TIME } from "@/i18n/translate";
import { getT } from "@/i18n/server";

/** Order pages are private: never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Your order"),
    robots: { index: false, follow: false },
  };
}

const longDate: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  weekday: "long",
  month: "long",
  day: "numeric",
};
const shortDate: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  month: "long",
  day: "numeric",
};

async function OrderStatus({ params, searchParams }: PageProps<"/[lang]/orders/[id]">) {
  const t = await getT();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  // Request-time only: access depends on the signed link or the session.
  await connection();
  const token = typeof query.t === "string" ? query.t : null;
  const order = await getAuthorisedOrder(id, token);
  if (!order) notFound();

  const returns = await listReturnsForOrder(order.id);
  const eligibility = returnEligibility(order, returns, new Date());
  const signed = `t=${encodeURIComponent(orderAccessToken(order.id))}`;
  const trackable = isTrackable(order.status);
  // Each seller's progress on their items; the shop's name is never shown to shoppers.
  const sellers = order.vendorIds
    .map((vendorId) => merchantOrderView(order, vendorId))
    .filter((v): v is NonNullable<typeof v> => v !== null)
    .map((v) => ({
      key: v.lines[0]?.sku ?? v.id,
      stage: v.stage,
      expectedTo: v.expectedTo,
      updatedAt: v.history.at(-1)?.at,
      items: v.lines.map((l) => l.name),
    }));
  const delivered = ["delivered", "partially_refunded", "refunded"].includes(order.status);

  return (
    <div className="container-page pt-10 pb-24">
      <p className="text-label text-ink-subtle">{t("Order {number}", { number: order.number })}</p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-5xl">{t(STATUS_LABELS[order.status])}</h1>
        <Badge tone={order.status === "cancelled" ? "sale" : "muted"}>
          {t("Placed {placedAt}", { placedAt: t.date(order.placedAt, shortDate) })}
        </Badge>
      </div>
      {trackable && !delivered && (
        <p className="mt-4 text-lg text-ink-soft">
          {t("Estimated delivery")} {t.date(order.delivery.estimatedFrom, longDate)} –{" "}
          {t.date(order.delivery.estimatedTo, longDate)}
        </p>
      )}
      {order.status === "pending_payment" && (
        <p className="mt-4 text-ink-soft">
          {t("We're waiting for your payment.")}{" "}
          <Link href={`/order-confirmation/${order.id}?${signed}`}>
            {t("Complete your payment")}
          </Link>
        </p>
      )}
      {order.status === "cancelled" && (
        <p className="mt-4 text-ink-soft">
          {t("This order was cancelled. If you were charged, the refund is on its way to you.")}
        </p>
      )}

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-12">
          {trackable && (
            <section aria-labelledby="progress-title">
              <h2 id="progress-title" className="text-label">
                {t("Progress")}
              </h2>
              <div className="mt-6">
                <TrackingTimeline steps={trackingTimeline(order)} />
              </div>
              {order.shipments.length > 0 && (
                <ul className="mt-8 flex flex-col gap-3">
                  {order.shipments.map((s, i) => (
                    <li key={s.id} className="flex items-start gap-3 bg-surface p-4 text-sm">
                      <TruckIcon />
                      <span>
                        <span className="font-medium">
                          {order.shipments.length > 1
                            ? t("Parcel {value1}: ", { value1: i + 1 })
                            : ""}
                          {s.carrier}
                        </span>
                        <span className="block text-ink-soft">
                          {t("Tracking number")}{" "}
                          <span className="tabular-nums">{s.trackingNumber}</span>
                          {s.deliveredAt
                            ? t(" · Delivered {value1}", {
                                value1: t.date(s.deliveredAt, shortDate),
                              })
                            : s.shippedAt
                              ? t(" · Shipped {value1}", { value1: t.date(s.shippedAt, shortDate) })
                              : ""}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {trackable && sellers.length > 0 && (
            <section aria-labelledby="sellers-title">
              <h2 id="sellers-title" className="text-label">
                {sellers.length > 1 ? t("Updates on your items") : t("Update from the seller")}
              </h2>
              <ul className="mt-5 flex flex-col gap-3">
                {sellers.map((seller) => (
                  <li key={seller.key} className="bg-surface p-4 text-sm">
                    <p className="font-medium">{t(SHOPPER_STAGE_LABELS[seller.stage])}</p>
                    {seller.expectedTo && seller.stage !== "delivered" && (
                      <p className="mt-1">
                        {t("Expected delivery {date}", {
                          date: t.date(seller.expectedTo, longDate),
                        })}
                      </p>
                    )}
                    <p className="mt-1 text-ink-soft">{seller.items.join(", ")}</p>
                    {seller.updatedAt && (
                      <p className="mt-1 text-xs text-ink-subtle">
                        {t("Updated {date}", { date: t.date(seller.updatedAt, DATE_TIME) })}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="items-title">
            <h2 id="items-title" className="text-label">
              {t("Items")}
            </h2>
            <OrderLineList lines={order.lines} className="mt-5" />
          </section>

          <div className="grid gap-8 sm:grid-cols-2">
            <AddressBlock title={t("Shipping to")} address={order.shippingAddress} />
            <div className="text-sm">
              <h3 className="text-label">{t("Delivery")}</h3>
              <p className="mt-2 text-ink-soft">
                {t("{Standard} delivery", {
                  Standard: order.delivery.method === "express" ? t("Express") : t("Standard"),
                })}
              </p>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-6">
          <OrderTotals order={order} />
          <div className="flex flex-wrap gap-3">
            <ReorderButton
              lines={order.lines.map((l) => ({
                sku: l.sku,
                productId: l.productId,
                quantity: l.quantity,
              }))}
            />
            <ButtonLink href={`/orders/${order.id}/invoice?${signed}`} variant="secondary">
              {t("Invoice")}
            </ButtonLink>
          </div>

          <section aria-labelledby="returns-title" className="bg-surface-muted p-6 text-sm">
            <h2 id="returns-title" className="flex items-center gap-2 text-label">
              <ReturnIcon /> {t("Returns")}
            </h2>
            {returns.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2">
                {returns.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-4">
                    <NextLink
                      href={`/orders/${order.id}/returns/${r.id}?${signed}`}
                      className="underline underline-offset-4"
                    >
                      {r.number}
                    </NextLink>
                    <span className="text-ink-soft">{t(RETURN_STATUS_LABELS[r.status])}</span>
                  </li>
                ))}
              </ul>
            )}
            {eligibility.eligible ? (
              <>
                <p className="mt-3 text-ink-soft">
                  {t("Free returns until")} {t.date(eligibility.deadline, longDate)}
                  {t(", by courier collection or in store.")}
                </p>
                <ButtonLink
                  href={`/orders/${order.id}/return?${signed}`}
                  variant="secondary"
                  className="mt-4"
                >
                  {t("Start a return")}
                </ButtonLink>
              </>
            ) : (
              <p className="mt-3 text-ink-soft">{INELIGIBLE_MESSAGES[eligibility.reason]}</p>
            )}
          </section>

          <p className="text-sm text-ink-soft">
            {t("Need help with this order?")} <Link href="/help/contact">{t("Contact us")}</Link>{" "}
            {t("and quote")} {order.number}.
          </p>
        </aside>
      </div>
    </div>
  );
}

/** Order tracking page, streamed because access depends on the signed link or session. */
export default function Page(props: PageProps<"/[lang]/orders/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="container-page pt-10 pb-24">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-4 h-12 w-96" />
          <Skeleton className="mt-12 h-96" />
        </div>
      }
    >
      <OrderStatus {...props} />
    </Suspense>
  );
}
