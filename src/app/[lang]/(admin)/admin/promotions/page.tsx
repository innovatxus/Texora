import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { PROMOTION_TYPE_LABELS, promotionFields } from "@/components/admin/promotion-fields";
import { AdminPageHeader, DataTable, Panel, StatusPill } from "@/components/admin/ui";
import { listPromotions } from "@/lib/admin/merch-service";
import { savePromotionAction } from "@/lib/admin/ops-actions";
import { requirePagePermission } from "@/lib/auth/guard";
import { isScheduledNow } from "@/lib/data/promotions";
import { requestTime } from "@/lib/time";
import type { Promotion } from "@/lib/validation";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import type { Translator } from "@/i18n/translate";

/** Promotions title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Promotions") };
}

const describe = (t: Translator, p: Promotion) =>
  p.type === "percent"
    ? t("{value}% off", { value: p.value })
    : p.type === "fixed"
      ? t("{amount} off", { amount: t.money(p.value) })
      : p.type === "tiered"
        ? (p.tiers ?? [])
            .map((tier) =>
              t("{value}% over {amount}", { value: tier.value, amount: t.money(tier.minSubtotal) }),
            )
            .join(t(", "))
        : t(PROMOTION_TYPE_LABELS[p.type]);

async function Promotions() {
  const t = await getT();
  await requirePagePermission("promotions.write");
  const promotions = await listPromotions();
  const now = requestTime();
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("Promotions")}
        description={t("Discounts, free shipping and their codes.")}
      />
      <DataTable
        caption={t("Promotions")}
        rows={promotions}
        rowKey={(p) => p.id}
        empty={t("No promotions yet.")}
        columns={[
          {
            header: "Promotion",
            cell: (p) => (
              <NextLink href={`/admin/promotions/${p.id}`} className="font-medium underline">
                {p.name}
              </NextLink>
            ),
          },
          { header: "Offer", cell: (p) => describe(t, p) },
          { header: "How", cell: (p) => (p.automatic ? t("Automatic") : t("Code")) },
          {
            header: "Window",
            cell: (p) =>
              p.schedule.startsAt || p.schedule.endsAt
                ? `${p.schedule.startsAt ? t.date(p.schedule.startsAt) : "Now"} – ${p.schedule.endsAt ? t.date(p.schedule.endsAt) : "open"}`
                : "Always",
          },
          { header: "Priority", cell: (p) => p.priority, align: "right" },
          {
            header: "Status",
            cell: (p) =>
              !p.active ? (
                <StatusPill>{t("Off")}</StatusPill>
              ) : isScheduledNow(p, now) ? (
                <StatusPill tone="success">{t("Running")}</StatusPill>
              ) : (
                <StatusPill tone="warning">{t("Scheduled")}</StatusPill>
              ),
          },
        ]}
      />
      <Panel title={t("New promotion")}>
        <ActionForm
          action={savePromotionAction}
          submitLabel={t("Create promotion")}
          done="Promotion created"
          variant="primary"
          className="grid gap-4 md:grid-cols-2"
          fields={promotionFields()}
        />
      </Panel>
    </div>
  );
}

/** Promotions: list with live status and a create form. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Promotions />
    </Suspense>
  );
}
