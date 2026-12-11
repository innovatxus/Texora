import { cityLine } from "@/config/locale";
import type { Metadata } from "next";
import Image from "next/image";
import { skipOptimizer } from "@/lib/media/optimizer";
import { notFound } from "next/navigation";
import { OrderProgress } from "@/components/merchant/orders/OrderProgress";
import { getMerchantContext } from "@/lib/merchant/context";
import { getMerchantOrder } from "@/lib/merchant/order-service";
import { MERCHANT_STAGE_LABELS } from "@/lib/merchant/orders";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Order") };
}

/**
 * One order, merchant's part only: their lines, the ship-to address and
 * parcels. Orders without the merchant's items are "not found" (not
 * forbidden), so order ids can't be probed.
 */
export default async function Page({ params }: PageProps<"/[lang]/merchant/orders/[id]">) {
  const t = await getT();
  const { session } = await getMerchantContext();
  const { id } = await params;
  const order = await getMerchantOrder(session.vendorId, id);
  if (!order) notFound();
  const a = order.shippingAddress;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <NextLink
          href="/merchant/orders"
          className="self-start text-sm underline underline-offset-4"
        >
          {t("Orders")}
        </NextLink>
        <h1 className="font-display text-4xl">{order.number}</h1>
        <p className="text-sm text-ink-soft">
          {t("Placed")} {t.date(order.placedAt)} · {t(MERCHANT_STAGE_LABELS[order.stage])} ·{" "}
          {order.deliveryMethod === "express" ? t("Express") : t("Standard")} {t("delivery")}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="items"
          className="border border-line bg-surface p-5 lg:col-span-2"
        >
          <h2 id="items" className="text-label">
            {t("Your items")}
          </h2>
          <ul className="mt-4 flex flex-col divide-y divide-line">
            {order.lines.map((line) => (
              <li key={line.sku} className="flex gap-4 py-3 text-sm">
                <div className="relative h-20 w-16 shrink-0 bg-surface-muted">
                  {line.imageUrl && (
                    <Image
                      src={line.imageUrl}
                      unoptimized={skipOptimizer(line.imageUrl)}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1">
                  <p className="font-medium">{line.name}</p>
                  <p className="text-ink-soft">
                    {line.colorName} {t("· Size {x} · Qty", { x: line.size.replace("x", " × ") })}{" "}
                    {line.quantity}
                  </p>
                  <p className="text-xs text-ink-subtle">{t("SKU {sku}", { sku: line.sku })}</p>
                </div>
                <p className="tabular-nums">{t.money(line.lineTotal)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t border-line pt-3 text-sm font-medium">
            <span>{t("Your total")}</span>
            <span className="tabular-nums">{t.money(order.total)}</span>
          </p>
        </section>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="ship-to" className="border border-line bg-surface p-5 text-sm">
            <h2 id="ship-to" className="text-label">
              {t("Ship to")}
            </h2>
            <address className="mt-3 not-italic">
              {a.firstName} {a.lastName}
              <br />
              {a.line1}
              {a.line2 ? (
                <>
                  <br />
                  {a.line2}
                </>
              ) : null}
              <br />
              {cityLine(a)}
              <br />
              {a.country}
            </address>
          </section>

          {order.stage !== "cancelled" && (
            <section aria-labelledby="progress" className="border border-line bg-surface p-5">
              <h2 id="progress" className="mb-1 text-label">
                {t("Order progress")}
              </h2>
              <p className="mb-4 text-xs text-ink-soft">
                {t("Each update is shared with the customer and the Texora team.")}
              </p>
              {order.stage === "delivered" ? (
                <p role="status" className="text-sm text-success">
                  {t("Delivered. Nothing left to do on this order.")}
                </p>
              ) : (
                <OrderProgress
                  orderId={order.id}
                  stage={order.stage}
                  estimatedTo={order.estimated.to}
                  {...(order.expectedTo ? { expectedTo: order.expectedTo } : {})}
                />
              )}
              {order.expectedTo && order.stage !== "delivered" && (
                <p className="mt-4 text-sm">
                  {t("Expected delivery: {date}", { date: t.date(order.expectedTo) })}
                </p>
              )}
            </section>
          )}
          {order.history.length > 0 && (
            <section
              aria-labelledby="updates"
              className="border border-line bg-surface p-5 text-sm"
            >
              <h2 id="updates" className="text-label">
                {t("Updates")}
              </h2>
              <ol className="mt-3 flex flex-col gap-2">
                {[...order.history].reverse().map((h, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span>
                      {h.expectedTo
                        ? t("Delivery date changed to {date}", { date: t.date(h.expectedTo) })
                        : t(MERCHANT_STAGE_LABELS[h.stage])}
                    </span>
                    <span className="shrink-0 text-ink-soft">{t.date(h.at, DATE_TIME)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {order.shipments.length > 0 && (
            <section
              aria-labelledby="parcels"
              className="border border-line bg-surface p-5 text-sm"
            >
              <h2 id="parcels" className="text-label">
                {t("Parcels")}
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {order.shipments.map((s) => (
                  <li key={s.id}>
                    {s.carrier} · {s.trackingNumber}
                    <span className="block text-ink-soft">
                      {s.status === "delivered" ? t("Delivered") : t("In transit")}
                      {s.shippedAt
                        ? t(" · shipped {value1}", { value1: t.date(s.shippedAt, DATE_TIME) })
                        : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
