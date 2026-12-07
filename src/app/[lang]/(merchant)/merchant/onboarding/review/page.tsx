import { governorateName } from "@/config/locale";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckIcon } from "@/components/icons";
import { SubmitShop } from "@/components/merchant/onboarding/SubmitShop";
import { ShopHeader } from "@/components/merchant/shop/ShopHeader";
import {
  LOCATION_TYPES,
  PLATFORM_RETURN_POLICY,
  PROCESSING_TIMES,
  SHOP_TYPES,
} from "@/config/merchant";
import { getMerchantContext } from "@/lib/merchant/context";
import { shopBlockers, type Blocker } from "@/lib/merchant/onboarding";
import { listLocations } from "@/lib/merchant/repositories/locations";
import { SHOP_STATUS_LABELS } from "@/lib/merchant/status";
import { weeklyHours, DAY_NAMES } from "@/lib/stores/hours";
import { cn } from "@/lib/utils/cn";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Review & submit") };
}

/** Everything a shop needs before it can be submitted, in journey order, with how to fix each. */
const REQUIREMENTS: ReadonlyArray<{
  key: Blocker["key"];
  label: string;
  hint: string;
  /** The fix link's text. */
  action: string;
  href: string;
}> = [
  {
    key: "email",
    label: "Verify your email",
    hint: "Open the link we emailed you, or send a new one from the banner at the top.",
    action: "Verify your email",
    href: "/merchant/verify-email",
  },
  {
    key: "basics",
    label: "Shop basics",
    hint: "Your shop name, web address and what you sell.",
    action: "Add your basics",
    href: "/merchant/onboarding/basics",
  },
  {
    key: "logo",
    label: "Logo",
    hint: "Upload a square image, at least 512×512 px.",
    action: "Upload a logo",
    href: "/merchant/onboarding/branding",
  },
  {
    key: "contact",
    label: "Contact & policies",
    hint: "Save this step once so we know how to reach you.",
    action: "Finish contact & policies",
    href: "/merchant/onboarding/contact",
  },
  {
    key: "location",
    label: "Ship-from location",
    hint: "The address couriers collect your orders from.",
    action: "Add a location",
    href: "/merchant/onboarding/locations",
  },
];

async function Summary({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  const t = await getT();
  return (
    <section className="flex flex-col gap-3 border border-line bg-surface p-5">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-label">{title}</h3>
        <NextLink
          href={href}
          className="min-h-11 content-center text-sm underline underline-offset-4"
        >
          {t("Edit")}
          <span className="sr-only"> {title.toLowerCase()}</span>
        </NextLink>
      </div>
      <div className="text-sm text-ink-soft">{children}</div>
    </section>
  );
}

/** Step 5: a checklist of what's still missing beside everything at a glance, a live preview, and submit (journey Â§6.5). */
export default async function Page() {
  const t = await getT();
  const { merchant, shop } = await getMerchantContext();
  if (!shop) redirect("/merchant/onboarding/basics");
  const locations = await listLocations(shop.id);
  const blockers = shopBlockers(merchant, shop, locations);
  const missing = new Set(blockers.map((b) => b.key));
  const submittable = shop.status === "draft" || shop.status === "changes_requested";
  const typeLabel = (v: string) => LOCATION_TYPES.find((t) => t.value === v)?.label ?? v;
  const doneCount = REQUIREMENTS.length - missing.size;

  return (
    <section aria-labelledby="step-title" className="flex flex-col gap-8">
      <div>
        <h2 id="step-title" className="font-display text-3xl">
          {t("Review & submit")}
        </h2>
        <p className="mt-2 text-ink-soft">
          {t("Status:")} {t(SHOP_STATUS_LABELS[shop.status])}
          {t(". Check everything, then submit your shop for review.")}
        </p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        {/* The checklist comes first on phones, and sits beside the review on wide screens. */}
        <aside
          aria-labelledby="checklist-title"
          className={cn(
            "flex flex-col gap-5 border bg-surface p-5 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1",
            submittable && missing.size > 0 ? "border-warning" : "border-line",
          )}
        >
          <div>
            <h3 id="checklist-title" className="font-medium">
              {!submittable
                ? t("Submission")
                : missing.size === 0
                  ? t("Ready to submit")
                  : t.plural(missing.size, "{count} thing missing", "{count} things missing")}
            </h3>
            <p className="mt-1 text-sm text-ink-soft">
              {t("{done} of {total} done", { done: doneCount, total: REQUIREMENTS.length })}
            </p>
            <div className="mt-2 h-1 bg-line" aria-hidden="true">
              <div
                className={cn("h-full", missing.size > 0 ? "bg-warning" : "bg-ink")}
                style={{ width: `${(doneCount / REQUIREMENTS.length) * 100}%` }}
              />
            </div>
          </div>

          <ul className="flex flex-col gap-4 text-sm">
            {REQUIREMENTS.map((r) => {
              const done = !missing.has(r.key);
              return (
                <li key={r.key} className="flex gap-3">
                  <span
                    className={cn(
                      "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                      done ? "border-ink bg-ink text-canvas" : "border-warning",
                    )}
                  >
                    {done && <CheckIcon size={20} className="size-3.5" />}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className={cn("font-medium", !done && "text-warning")}>
                      {r.label}
                      <span className="sr-only">{done ? t(" (done)") : t(" (missing)")}</span>
                    </span>
                    {!done && (
                      <>
                        <span className="text-ink-soft">{r.hint}</span>
                        <NextLink
                          href={r.href}
                          className="min-h-11 content-center font-medium underline underline-offset-4"
                        >
                          {r.action}
                        </NextLink>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>

          {submittable ? (
            <SubmitShop shopId={shop.id} missing={blockers.map((b) => b.message)} />
          ) : (
            <p role="status" className="text-sm">
              {shop.status === "pending_review"
                ? t("Your shop is in review — we usually reply within 1 business day.")
                : t("Your shop is {value1}.", {
                    value1: t(SHOP_STATUS_LABELS[shop.status]).toLowerCase(),
                  })}
            </p>
          )}
        </aside>

        <div className="flex flex-col gap-8 lg:col-start-1 lg:row-start-1">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Summary title={t("Basics")} href="/merchant/onboarding/basics">
              <p className="font-medium text-ink">{shop.name}</p>
              <p>
                {t("texora.com/shops/")}
                {shop.slug}
              </p>
              <p>{SHOP_TYPES.find((t) => t.value === shop.shopType)?.label}</p>
              <p>{t("{categoryKeys} categories", { categoryKeys: shop.categoryKeys.length })}</p>
            </Summary>
            <Summary title={t("Branding")} href="/merchant/onboarding/branding">
              <p>
                {t("Logo:")}{" "}
                {shop.logo ? (
                  t("Added")
                ) : (
                  <strong className="text-warning">{t("Missing (required)")}</strong>
                )}
              </p>
            </Summary>
            <Summary title={t("Contact & policies")} href="/merchant/onboarding/contact">
              <p>{shop.contact.email}</p>
              <p>
                {t("Returns: {summary} (Texora's policy)", {
                  summary: t(PLATFORM_RETURN_POLICY.summary),
                })}
              </p>
              <p>
                {t("Ships in")}{" "}
                {t(PROCESSING_TIMES.find((p) => p.value === shop.shipping.processingTime)?.label)}
              </p>
            </Summary>
            <Summary title={t("Locations")} href="/merchant/onboarding/locations">
              {locations.length === 0 ? (
                <p>{t("None yet")}</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {locations.map((l) => (
                    <li key={l.id}>
                      {l.name} — {l.types.map(typeLabel).join(", ")}, {l.address.city}
                    </li>
                  ))}
                </ul>
              )}
            </Summary>
          </div>

          <section aria-labelledby="preview-title" className="flex flex-col gap-3">
            <h3 id="preview-title" className="text-label">
              {t("Preview: your shop page")}
            </h3>
            <div className="overflow-hidden border border-line bg-canvas pb-8">
              <ShopHeader shop={shop} headingLevel={2} />
              {locations.some((l) => l.types.includes("retail")) && (
                <div className="container-page mt-8 grid gap-4 sm:grid-cols-2">
                  {locations
                    .filter((l) => l.types.includes("retail"))
                    .map((l) => (
                      <div key={l.id} className="text-sm">
                        <p className="font-medium">{l.name}</p>
                        <p className="text-ink-soft">
                          {l.address.line1}, {l.address.city}, {governorateName(l.address.region)}
                        </p>
                        <ul className="mt-2 text-ink-soft">
                          {weeklyHours(l).map((d) => (
                            <li key={d.day}>
                              {t(DAY_NAMES[d.day])}: {d.text}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
