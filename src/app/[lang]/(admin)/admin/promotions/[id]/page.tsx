import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/admin/ActionButton";
import { ActionForm } from "@/components/admin/ActionForm";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { promotionFields } from "@/components/admin/promotion-fields";
import { AdminPageHeader, DataTable, Panel, StatusPill } from "@/components/admin/ui";
import { listPromoCodes } from "@/lib/admin/merch-service";
import {
  generateCodesAction,
  savePromotionAction,
  setPromoCodeActiveAction,
} from "@/lib/admin/ops-actions";
import { requirePagePermission } from "@/lib/auth/guard";
import { getPromotion } from "@/lib/data/promotions";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

/** Promotion editor title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Promotion") };
}

async function EditPromotion({ params }: PageProps<"/[lang]/admin/promotions/[id]">) {
  const t = await getT();
  await requirePagePermission("promotions.write");
  const { id } = await params;
  const [promotion, codes] = await Promise.all([getPromotion(id), listPromoCodes(id)]);
  if (!promotion) notFound();
  const used = codes.reduce((n, c) => n + c.usedCount, 0);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow={
          <NextLink href="/admin/promotions" className="underline">
            Promotions
          </NextLink>
        }
        title={promotion.name}
        description={t("{length} codes · used {used} times", { length: codes.length, used: used })}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel title={t("Details")}>
          <ActionForm
            action={savePromotionAction}
            payload={{ id: promotion.id }}
            submitLabel={t("Save")}
            variant="primary"
            resetOnSuccess={false}
            className="grid gap-4 md:grid-cols-2"
            fields={promotionFields(promotion)}
          />
        </Panel>
        <aside className="flex flex-col gap-6">
          <Panel title={t("Generate codes")}>
            <ActionForm
              action={generateCodesAction}
              payload={{ promotionId: promotion.id }}
              submitLabel={t("Generate")}
              done="Codes created"
              fields={[
                {
                  name: "prefix",
                  label: t("Prefix"),
                  type: "text",
                  required: true,
                  placeholder: "FALL",
                },
                {
                  name: "count",
                  label: t("How many"),
                  type: "number",
                  required: true,
                  defaultValue: "50",
                },
                {
                  name: "usageLimit",
                  label: t("Uses per code"),
                  type: "number",
                  hint: t("Empty for unlimited"),
                },
                { name: "perCustomerLimit", label: t("Uses per customer"), type: "number" },
              ]}
            />
          </Panel>
        </aside>
      </div>
      <Panel title={t("Codes")}>
        <DataTable
          caption={t("Promo codes for this promotion")}
          rows={codes}
          rowKey={(c) => c.code}
          empty={t("No codes. Automatic promotions don't need one.")}
          columns={[
            { header: "Code", cell: (c) => <span className="font-mono">{c.code}</span> },
            {
              header: "Used",
              cell: (c) => `${c.usedCount}${c.usageLimit ? ` / ${c.usageLimit}` : ""}`,
              align: "right",
            },
            { header: "Per customer", cell: (c) => c.perCustomerLimit ?? "—", align: "right" },
            {
              header: "Status",
              cell: (c) => (
                <StatusPill tone={c.active ? "success" : "neutral"}>
                  {c.active ? t("On") : t("Off")}
                </StatusPill>
              ),
            },
            {
              header: "Action",
              cell: (c) => (
                <ActionButton
                  action={setPromoCodeActiveAction}
                  payload={{ code: c.code, active: !c.active }}
                >
                  {c.active ? t("Turn off") : t("Turn on")}
                </ActionButton>
              ),
            },
          ]}
        />
      </Panel>
    </div>
  );
}

/** One promotion: details, code generation and codes. */
export default function Page(props: PageProps<"/[lang]/admin/promotions/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditPromotion {...props} />
    </Suspense>
  );
}
