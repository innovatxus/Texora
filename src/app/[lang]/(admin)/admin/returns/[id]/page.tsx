import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ActionButton } from "@/components/admin/ActionButton";
import { ActionForm } from "@/components/admin/ActionForm";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { ReceiveReturnForm } from "@/components/admin/ReceiveReturnForm";
import { ReturnStatusPill } from "@/components/admin/status";
import { AdminPageHeader, DataTable, DetailList, Panel } from "@/components/admin/ui";
import { formatSize } from "@/components/orders/OrderParts";
import {
  decideReturnAction,
  refundReturnAction,
  resendReturnInstructionsAction,
} from "@/lib/admin/sales-actions";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission, type Permission } from "@/lib/auth/rbac";
import { listStores } from "@/lib/data/catalog-structure";
import { getOrder } from "@/lib/data/orders";
import { getReturn } from "@/lib/data/returns";
import { RETURN_REASONS, RETURN_STATUS_LABELS } from "@/lib/returns/policy";
import { ONLINE_LOCATION } from "@/lib/validation";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Return detail title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Return") };
}

async function ReturnDetail({ params }: PageProps<"/[lang]/admin/returns/[id]">) {
  const t = await getT();
  await connection();
  const session = await requirePagePermission("returns.read");
  const can = (p: Permission) => hasPermission(session.role, p);
  const { id } = await params;
  const record = await getReturn(id);
  if (!record) notFound();
  const [order, stores] = await Promise.all([getOrder(record.orderId), listStores()]);
  const lineFor = (sku: string) => order?.lines.find((l) => l.sku === sku);
  const label = (sku: string) => {
    const l = lineFor(sku);
    return l ? `${l.name}, ${l.colorName}, ${formatSize(l.size)}` : sku;
  };
  const store = stores.find((s) => s.id === record.storeId);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow={
          <NextLink href="/admin/returns" className="underline">
            Returns
          </NextLink>
        }
        title={record.number}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <ReturnStatusPill status={record.status} /> Requested{" "}
            {t.date(record.createdAt, DATE_TIME)} by {record.email}
          </span>
        }
        actions={
          can("emails.resend") && (
            <ActionButton
              action={resendReturnInstructionsAction}
              payload={{ returnId: record.id }}
              done="Email sent"
            >
              {t("Resend instructions")}
            </ActionButton>
          )
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-6">
          <Panel title={t("Items")}>
            <DataTable
              caption={t("Returned items")}
              rows={record.lines}
              rowKey={(l) => l.sku}
              columns={[
                { header: "Item", cell: (l) => label(l.sku) },
                { header: "SKU", cell: (l) => <span className="font-mono text-xs">{l.sku}</span> },
                { header: "Qty", cell: (l) => l.quantity, align: "right" },
                {
                  header: "Reason",
                  cell: (l) => (
                    <>
                      {RETURN_REASONS.find((r) => r.value === l.reason)?.label ?? l.reason}
                      {l.comment && (
                        <span className="block text-xs text-ink-soft">“{l.comment}”</span>
                      )}
                    </>
                  ),
                },
                { header: "Condition", cell: (l) => l.condition ?? "—" },
              ]}
            />
          </Panel>
          <Panel title={t("History")}>
            <ol className="flex flex-col gap-2">
              {record.statusHistory.map((h, i) => (
                <li key={`${h.status}-${i}`} className="flex gap-3">
                  <span className="w-36 text-ink-subtle">{t.date(h.at, DATE_TIME)}</span>
                  <span>{t(RETURN_STATUS_LABELS[h.status])}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <aside className="flex flex-col gap-6">
          <Panel title={t("Details")}>
            <DetailList
              items={[
                [
                  "Order",
                  can("orders.read") ? (
                    <NextLink href={`/admin/orders/${record.orderId}`} className="underline">
                      {record.orderNumber}
                    </NextLink>
                  ) : (
                    record.orderNumber
                  ),
                ],
                [
                  "Method",
                  record.method === "mail"
                    ? "Courier collection"
                    : `In store: ${store?.name ?? record.storeId}`,
                ],
                [
                  "Label",
                  record.label ? `${record.label.carrier} ${record.label.trackingNumber}` : "—",
                ],
                [
                  "Refund to",
                  record.refundTo === "store_credit" ? "Store credit" : "Original payment",
                ],
                ["Estimate", t.money(record.refundEstimate)],
                [
                  "Refunded",
                  record.refundAmount !== undefined ? t.money(record.refundAmount) : "—",
                ],
                ...(record.staffNote ? [["Note", record.staffNote] as [string, string]] : []),
              ]}
            />
          </Panel>

          {record.status === "requested" && can("returns.approve") && (
            <Panel title={t("Decision")}>
              <div className="flex flex-col gap-3">
                <ActionButton
                  action={decideReturnAction}
                  payload={{ returnId: record.id, decision: "approved" }}
                  variant="primary"
                  done="Approved"
                >
                  {t("Approve")}
                </ActionButton>
                <ActionForm
                  action={decideReturnAction}
                  payload={{ returnId: record.id, decision: "denied" }}
                  submitLabel={t("Deny")}
                  done="Denied"
                  confirm="Deny this return? The customer is emailed the reason you give."
                  fields={[{ name: "note", label: t("Reason for the customer"), type: "text" }]}
                />
              </div>
            </Panel>
          )}

          {["approved", "in_transit"].includes(record.status) && can("returns.receive") && (
            <Panel title={t("Receive")}>
              <ReceiveReturnForm
                returnId={record.id}
                lines={record.lines.map((l) => ({
                  sku: l.sku,
                  label: label(l.sku),
                  quantity: l.quantity,
                }))}
                locations={[
                  { value: ONLINE_LOCATION, label: t("Online warehouse") },
                  ...stores.map((s) => ({ value: s.id, label: s.name })),
                ]}
                defaultLocation={
                  record.method === "store" && record.storeId ? record.storeId : ONLINE_LOCATION
                }
              />
            </Panel>
          )}

          {["received", "inspected"].includes(record.status) && can("orders.refund") && (
            <Panel title={t("Refund")}>
              <p className="mb-3 text-ink-soft">
                {t("Estimated")} {t.money(record.refundEstimate)}
                {record.refundTo === "store_credit"
                  ? t(", issued as a store credit gift card emailed to the customer.")
                  : t(", back to the original payment.")}{" "}
                {t("Leave the amount empty to refund the estimate.")}
              </p>
              <ActionForm
                action={refundReturnAction}
                payload={{ returnId: record.id }}
                submitLabel={t("Refund return")}
                done="Refunded"
                confirm="Refund this return?"
                fields={[
                  { name: "amount", label: t("Amount (EGP)"), type: "number", step: "0.01" },
                ]}
              />
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}

/** One return: items, history and the next step for its status. */
export default function Page(props: PageProps<"/[lang]/admin/returns/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ReturnDetail {...props} />
    </Suspense>
  );
}
