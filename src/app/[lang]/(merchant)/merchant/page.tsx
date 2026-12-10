import type { Metadata } from "next";
import { CheckIcon } from "@/components/icons";
import { ButtonLink } from "@/components/primitives";
import { MERCHANT_LIMITS } from "@/config/merchant";
import { listAuditLogs } from "@/lib/data/admin-records";
import { getShopAnalytics } from "@/lib/analytics/service";
import { getMerchantContext } from "@/lib/merchant/context";
import { setupChecklist } from "@/lib/merchant/onboarding";
import { listLocations } from "@/lib/merchant/repositories/locations";
import { cn } from "@/lib/utils/cn";
import type { Shop } from "@/lib/validation/merchant";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Home") };
}

/** Plain words for audit actions on a shop. */
const ACTIVITY: Record<string, string> = {
  "shops.create": "Shop created",
  "shops.update_basics": "Shop details updated",
  "shops.update_branding": "Branding updated",
  "shops.update_policies": "Policies updated",
  "shops.add_location": "Location added",
  "shops.update_location": "Location updated",
  "shops.archive_location": "Location archived",
  "shops.submit": "Shop submitted for review",
  "shops.approve": "Shop approved",
  "shops.request_changes": "Changes requested",
  "shops.reject": "Shop not approved",
  "shops.suspend": "Shop paused",
  "shops.reinstate": "Shop live again",
  "shops.close": "Shop closed",
  "shops.reopen": "Shop reopened",
};

async function StatusCard({ shop, stepsDone }: { shop: Shop | null; stepsDone: number }) {
  const t = await getT();
  const latestReasons =
    [...(shop?.reviewNotes ?? [])].reverse().find((n) => n.reasons.length > 0)?.reasons ?? [];
  const content: { text: React.ReactNode; action: { href: string; label: string } } = !shop
    ? {
        text: t("Finish setting up your shop. 0 of 5 steps done."),
        action: { href: "/merchant/onboarding", label: t("Continue setup") },
      }
    : {
        draft: {
          text: t("Finish setting up your shop. {stepsDone} of 5 steps done.", {
            stepsDone: stepsDone,
          }),
          action: { href: "/merchant/onboarding", label: t("Continue setup") },
        },
        pending_review: {
          text: t("Your shop is in review — we usually reply within 1 business day."),
          action: { href: "/merchant/products/new", label: t("Add a product") },
        },
        changes_requested: {
          text: (
            <>
              {t("We need a few changes before your shop goes live:")}
              <ul className="mt-2 list-disc ps-5">
                {latestReasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          ),
          action: { href: "/merchant/onboarding/review", label: t("Make changes") },
        },
        approved: {
          text: (
            <>
              {t("Your shop is live.")}{" "}
              <NextLink href={`/shops/${shop.slug}`} className="underline underline-offset-4">
                {t("View your shop page")}
              </NextLink>
            </>
          ),
          action: { href: "/merchant/products/new", label: t("Add a product") },
        },
        suspended: {
          text: t(
            "Your shop is paused and hidden from shoppers.{value1} Contact merchant support to resolve it.",
            { value1: shop.statusReason ? ` Reason: ${shop.statusReason}.` : "" },
          ),
          action: { href: "/help/merchants", label: t("Contact support") },
        },
        closed: {
          text: t("Your shop is closed. You can reopen it until {value1}.", {
            value1: shop.closedAt
              ? t.date(
                  new Date(
                    shop.closedAt.getTime() + MERCHANT_LIMITS.shop.reopenWithinDays * 86_400_000,
                  ),
                )
              : "30 days after closing",
          }),
          action: { href: "/merchant/shop/profile", label: t("Reopen shop") },
        },
      }[shop.status];

  return (
    <section
      aria-labelledby="status-title"
      className="flex flex-col gap-4 border border-ink bg-surface p-6"
    >
      <h2 id="status-title" className="text-label">
        {shop ? shop.name : t("Your shop")}
      </h2>
      <div className="text-lg">{content.text}</div>
      <ButtonLink href={content.action.href} className="self-start">
        {content.action.label}
      </ButtonLink>
    </section>
  );
}

/** Merchant home (journey §7): status and next action, checklist, counts, recent activity. */
export default async function Page() {
  const t = await getT();
  const { merchant, shop, session } = await getMerchantContext();
  const [locations, sales] = await Promise.all([
    shop ? listLocations(shop.id) : Promise.resolve([]),
    shop?.status === "approved" ? getShopAnalytics(session.vendorId, 30) : Promise.resolve(null),
  ]);
  const counters = shop?.counters;
  const productCount = counters
    ? counters.live + counters.draft + counters.inReview + counters.changesRequested
    : 0;
  const checklist = setupChecklist(merchant, shop, locations, productCount);
  const activity = shop
    ? await listAuditLogs({ target: { type: "shop", id: shop.id }, limit: 10 })
    : { items: [] };

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <h1 className="font-display text-4xl">
        {t("Welcome, {displayName}", { displayName: merchant.displayName })}
      </h1>
      <StatusCard
        shop={shop}
        stepsDone={shop?.completedSteps.filter((s) => s !== "review").length ?? 0}
      />

      {sales && (
        <section aria-labelledby="sales-title" className="border border-line bg-surface p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="sales-title" className="text-label">
              {t("Sales, last 30 days")}
            </h2>
            <NextLink href="/merchant/analytics" className="text-sm underline underline-offset-4">
              {t("See analytics")}
            </NextLink>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {(
              [
                ["Net sales", t.money(sales.totals.net)],
                ["Orders", t.number(sales.totals.orders)],
                ["Items sold", t.number(sales.totals.units)],
                ["Your earnings", t.money(sales.payout)],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-sm text-ink-soft">{t(label)}</dt>
                <dd className="font-display text-2xl tabular-nums sm:text-3xl">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="checklist-title" className="border border-line bg-surface p-6">
          <h2 id="checklist-title" className="text-label">
            {t("Setup checklist")}
          </h2>
          <ol className="mt-4 flex flex-col gap-1">
            {checklist.map((item) => (
              <li key={item.label}>
                <NextLink
                  href={item.href}
                  className="flex min-h-11 items-center gap-3 hover:underline"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center border",
                      item.done ? "border-ink bg-ink text-surface" : "border-ink-subtle",
                    )}
                  >
                    {item.done && <CheckIcon className="size-4" />}
                  </span>
                  <span className={cn(item.done && "text-ink-soft")}>
                    {t(item.label)}
                    <span className="sr-only">{item.done ? t(" (done)") : t(" (to do)")}</span>
                  </span>
                </NextLink>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="counts-title" className="border border-line bg-surface p-6">
          <h2 id="counts-title" className="text-label">
            {t("Products")}
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {(
              [
                ["Live", counters?.live ?? 0, "live"],
                ["Drafts", counters?.draft ?? 0, "draft"],
                ["In review", counters?.inReview ?? 0, "in_review"],
                ["Changes requested", counters?.changesRequested ?? 0, "changes_requested"],
                ["Low stock", counters?.lowStock ?? 0, "low_stock"],
              ] as const
            ).map(([label, value, filter]) => (
              <div key={label}>
                <dt className="text-sm text-ink-soft">{t(label)}</dt>
                <dd className="font-display text-3xl">
                  <NextLink
                    href={`/merchant/products?status=${filter}`}
                    className="hover:underline"
                  >
                    {value}
                    <span className="sr-only"> {t("{label} products", { label: t(label) })}</span>
                  </NextLink>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section aria-labelledby="activity-title" className="border border-line bg-surface p-6">
        <h2 id="activity-title" className="text-label">
          {t("Recent activity")}
        </h2>
        {activity.items.length === 0 ? (
          <p className="mt-4 text-sm text-ink-soft">{t("Activity from your shop appears here.")}</p>
        ) : (
          <ul className="mt-4 flex flex-col divide-y divide-line text-sm">
            {activity.items.map((log) => (
              <li key={log.id} className="flex justify-between gap-4 py-2">
                <span>{ACTIVITY[log.action] ?? log.action}</span>
                <time dateTime={log.at.toISOString()} className="text-ink-soft">
                  {t.date(log.at, DATE_TIME)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
