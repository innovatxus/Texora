import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionButton } from "@/components/admin/ActionButton";
import { ActionForm } from "@/components/admin/ActionForm";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminPageHeader, DataTable, Panel } from "@/components/admin/ui";
import { decidePriceChangeAction, setPriceAction } from "@/lib/admin/catalog-actions";
import { listPriceRequests } from "@/lib/admin/merch-service";
import { percentOff } from "@/lib/admin/pricing";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission } from "@/lib/auth/rbac";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Price changes title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Price changes") };
}

async function Pricing() {
  const t = await getT();
  const session = await requirePagePermission("pricing.write");
  const canApprove = hasPermission(session.role, "pricing.approve");
  const [pending, approved, rejected] = await Promise.all([
    listPriceRequests("pending"),
    listPriceRequests("approved"),
    listPriceRequests("rejected"),
  ]);
  const decided = [...approved, ...rejected]
    .sort((a, b) => (b.decidedAt?.getTime() ?? 0) - (a.decidedAt?.getTime() ?? 0))
    .slice(0, 20);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("Price changes")}
        description={t("Approve requests from merchandisers and set markdowns.")}
      />
      <Panel title={t("Waiting for approval ({length})", { length: pending.length })}>
        <DataTable
          caption={t("Price change requests waiting for approval")}
          rows={pending}
          rowKey={(r) => r.id}
          empty={t("No requests waiting.")}
          columns={[
            {
              header: "SKU",
              cell: (r) => (
                <NextLink
                  href={`/admin/catalog/${r.productId}`}
                  className="font-mono text-xs underline"
                >
                  {r.sku}
                </NextLink>
              ),
            },
            { header: "Now", cell: (r) => t.money(r.currentPrice), align: "right" },
            {
              header: "Proposed",
              cell: (r) =>
                r.proposedCompareAtPrice
                  ? `${t.money(r.proposedPrice)} (was ${t.money(r.proposedCompareAtPrice)}, ${percentOff(r.proposedPrice, r.proposedCompareAtPrice)}% off)`
                  : t.money(r.proposedPrice),
              align: "right",
            },
            { header: "Reason", cell: (r) => r.reason },
            { header: "Requested", cell: (r) => t.date(r.createdAt, DATE_TIME) },
            {
              header: "Decision",
              cell: (r) =>
                canApprove ? (
                  <span className="flex gap-2">
                    <ActionButton
                      action={decidePriceChangeAction}
                      payload={{ requestId: r.id, decision: "approved" }}
                      variant="primary"
                    >
                      {t("Approve")}
                    </ActionButton>
                    <ActionButton
                      action={decidePriceChangeAction}
                      payload={{ requestId: r.id, decision: "rejected" }}
                    >
                      {t("Reject")}
                    </ActionButton>
                  </span>
                ) : (
                  <span className="text-ink-soft">{t("Needs a pricing approver")}</span>
                ),
            },
          ]}
        />
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title={t("Recently decided")}>
          <DataTable
            caption={t("Recently decided price changes")}
            rows={decided}
            rowKey={(r) => r.id}
            empty={t("Nothing decided yet.")}
            columns={[
              { header: "SKU", cell: (r) => <span className="font-mono text-xs">{r.sku}</span> },
              { header: "Price", cell: (r) => t.money(r.proposedPrice), align: "right" },
              { header: "Decision", cell: (r) => r.status },
              { header: "When", cell: (r) => (r.decidedAt ? t.date(r.decidedAt, DATE_TIME) : "—") },
            ]}
          />
        </Panel>
        <Panel title={t("Set a price or markdown")}>
          <ActionForm
            action={setPriceAction}
            submitLabel={t("Apply")}
            done="Price updated"
            confirm="Change this price now? It goes live immediately."
            fields={[
              {
                name: "sku",
                label: t("SKU"),
                type: "text",
                required: true,
                placeholder: "W104-CHARCOAL-R-M",
              },
              {
                name: "price",
                label: t("Price (EGP)"),
                type: "number",
                step: "0.01",
                required: true,
              },
              {
                name: "compareAtPrice",
                label: t("Compare-at price (EGP)"),
                type: "number",
                step: "0.01",
                hint: t("The original price, shown struck through. Leave empty for full price."),
              },
              { name: "reason", label: t("Reason"), type: "text", required: true },
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}

/** Price changes: approval queue, history and direct markdowns. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Pricing />
    </Suspense>
  );
}
