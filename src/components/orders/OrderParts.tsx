import { TAX_LABEL } from "@/lib/pricing/tax";
import { TIME_ZONE, cityLine } from "@/config/locale";
import { PriceDisplay } from "@/components/commerce/PriceDisplay";
import { ProductImage } from "@/components/commerce/ProductImage";
import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";
import type { Order } from "@/lib/validation";
import { getT } from "@/i18n/server";

const dayFormat: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
};

/** Shows waist × inseam sizes ("32x30") with a proper multiplication sign. */
export const formatSize = (size: string) => size.replace("x", " × ");

/** The snapshotted lines of an order. */
export async function OrderLineList({
  lines,
  className,
}: {
  lines: Order["lines"];
  className?: string;
}) {
  const t = await getT();
  return (
    <ul className={cn("flex flex-col divide-y divide-line border-y border-line", className)}>
      {lines.map((line) => (
        <li key={line.sku} className="flex gap-4 py-5 text-sm">
          <span className="relative aspect-3/4 w-20 shrink-0">
            <ProductImage src={line.imageUrl} alt={line.name} fill sizes="80px" />
          </span>
          <span className="flex flex-1 flex-col gap-1">
            <span className="font-medium">{line.name}</span>
            <span className="text-ink-soft">
              {line.colorName} {t("· Size {size} · Qty", { size: formatSize(line.size) })}{" "}
              {line.quantity}
            </span>
            {line.finalSale && <span className="text-xs text-sale">{t("Final sale")}</span>}
          </span>
          <PriceDisplay size="sm" price={line.lineTotal} showPercent={false} />
        </li>
      ))}
    </ul>
  );
}

/** Subtotal through total, with the redemptions that applied. */
export async function OrderTotals({ order }: { order: Pick<Order, "totals" | "payments"> }) {
  const t = await getT();
  const { totals } = order;
  const rows: Array<[string, string]> = [
    ["Subtotal", t.money(totals.subtotal)],
    ...(totals.discount > 0
      ? [["Discounts", `−${t.money(totals.discount)}`] as [string, string]]
      : []),
    ["Shipping", totals.shipping === 0 ? "Free" : t.money(totals.shipping)],
    [TAX_LABEL, t.money(totals.tax)],
    ...(totals.giftCard > 0
      ? [["Gift card", `−${t.money(totals.giftCard)}`] as [string, string]]
      : []),
    ...(totals.rewards > 0 ? [["Rewards", `−${t.money(totals.rewards)}`] as [string, string]] : []),
  ];
  return (
    <div className="flex flex-col gap-3 bg-surface p-6 text-sm">
      <dl className="flex flex-col gap-3">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <dt>{label}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-line pt-3 text-base font-medium">
          <dt>{t("Total")}</dt>
          <dd className="tabular-nums">{t.money(totals.total)}</dd>
        </div>
      </dl>
      {order.payments.some((p) => p.provider === "cod") && (
        <p className="text-xs text-ink-soft">{t("Pay by card or cash on delivery.")}</p>
      )}
    </div>
  );
}

/** A titled postal address. */
export function AddressBlock({
  title,
  address,
}: {
  title: string;
  address: Order["shippingAddress"];
}) {
  return (
    <div className="text-sm">
      <h3 className="text-label">{title}</h3>
      <address className="mt-2 text-ink-soft not-italic">
        {address.firstName} {address.lastName}
        <br />
        {address.line1}
        {address.line2 && (
          <>
            <br />
            {address.line2}
          </>
        )}
        <br />
        {cityLine(address)}
      </address>
    </div>
  );
}

/** One step of an order or return timeline. */
export interface TimelineStep {
  key: string;
  label: string;
  state: "done" | "current" | "upcoming";
  at?: Date;
}

/**
 * Vertical progress list. Completed steps show a check and their date; the
 * current step is marked with aria-current so screen readers announce it.
 */
export async function TrackingTimeline({ steps }: { steps: readonly TimelineStep[] }) {
  const t = await getT();
  return (
    <ol className="flex flex-col">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        return (
          <li
            key={step.key}
            aria-current={step.state === "current" ? "step" : undefined}
            className="relative flex gap-4 pb-6 last:pb-0"
          >
            {!last && (
              <span
                aria-hidden
                className={cn(
                  "absolute start-2.75 top-7 bottom-1 w-px",
                  step.state === "done" ? "bg-ink" : "bg-line",
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border",
                step.state === "done" && "border-ink bg-ink text-canvas",
                step.state === "current" && "border-ink bg-surface",
                step.state === "upcoming" && "border-line bg-surface",
              )}
            >
              {step.state === "done" ? (
                <CheckIcon size={20} className="size-3.5" />
              ) : step.state === "current" ? (
                <span className="size-2 rounded-full bg-ink" />
              ) : null}
            </span>
            <span className="flex flex-col pt-0.5 text-sm">
              <span className={cn(step.state === "upcoming" ? "text-ink-subtle" : "font-medium")}>
                {t(step.label)}
                <span className="sr-only">
                  {step.state === "done"
                    ? t(" (completed)")
                    : step.state === "current"
                      ? t(" (current step)")
                      : t(" (not started)")}
                </span>
              </span>
              {step.at && <span className="text-ink-soft">{t.date(step.at, dayFormat)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
