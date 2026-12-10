import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ActionButton } from "@/components/admin/ActionButton";
import { ActionForm } from "@/components/admin/ActionForm";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { OrderStatusPill, ReturnStatusPill } from "@/components/admin/status";
import { AdminPageHeader, DataTable, DetailList, Panel } from "@/components/admin/ui";
import { AddressBlock, OrderLineList, OrderTotals } from "@/components/orders/OrderParts";
import {
  addOrderNoteAction,
  addShipmentAction,
  cancelOrderAction,
  markDeliveredAction,
  markProcessingAction,
  refundOrderAction,
  resendConfirmationAction,
  updateShippingAddressAction,
} from "@/lib/admin/sales-actions";
import { GOVERNORATES } from "@/config/locale";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission, ROLE_LABELS, type Permission } from "@/lib/auth/rbac";
import { getStoreSettings } from "@/lib/data/admin-records";
import { getOrder } from "@/lib/data/orders";
import { listReturnsForOrder } from "@/lib/data/returns";
import { refundableAmount, refundedTotal } from "@/lib/orders/refund-policy";
import { STATUS_LABELS } from "@/lib/orders/tracking";
import { MERCHANT_STAGE_LABELS, merchantOrderView } from "@/lib/merchant/orders";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Order detail title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Order") };
}

const PAYMENT_LABELS: Record<string, string> = {
  paymob: "Card or wallet (Paymob)",
  cod: "Pay on delivery",
  gift_card: "Gift card",
  rewards: "Rewards",
};

async function OrderDetail({ params }: PageProps<"/[lang]/admin/orders/[id]">) {
  const t = await getT();
  await connection();
  const session = await requirePagePermission("orders.read");
  const can = (p: Permission) => hasPermission(session.role, p);
  const { id } = await params;
  const [order, returns, settings] = await Promise.all([
    getOrder(id),
    listReturnsForOrder(id),
    getStoreSettings(),
  ]);
  if (!order) notFound();
  // Each merchant's own progress on their items in this order.
  const sellers = order.vendorIds.flatMap((vendorId) => {
    const view = merchantOrderView(order, vendorId);
    return view ? [{ vendorId, view, shopName: view.lines[0]?.shopName ?? vendorId }] : [];
  });

  const refundable = refundableAmount(order);
  const unlimited = can("orders.refund_unlimited");
  const agentRoom = Math.max(0, settings.refundLimits.customer_service - refundedTotal(order));
  const shippable = ["placed", "processing", "partially_shipped"].includes(order.status);
  const cancellable = ["pending_payment", "placed", "processing"].includes(order.status);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow={
          <NextLink href="/admin/orders" className="underline">
            {t("Orders")}
          </NextLink>
        }
        title={order.number}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <OrderStatusPill status={order.status} />{" "}
            {t(
              order.userId
                ? "Placed {date} by {email} (account)"
                : "Placed {date} by {email} (guest)",
              {
                date: t.date(order.placedAt, DATE_TIME),
                email: order.email,
              },
            )}
          </span>
        }
        actions={
          <>
            {can("emails.resend") && order.status !== "pending_payment" && (
              <ActionButton
                action={resendConfirmationAction}
                payload={{ orderId: order.id }}
                done="Email sent"
              >
                {t("Resend confirmation")}
              </ActionButton>
            )}
            {can("fulfillment.write") && order.status === "placed" && (
              <ActionButton action={markProcessingAction} payload={{ orderId: order.id }}>
                {t("Start preparing")}
              </ActionButton>
            )}
            {can("fulfillment.write") && order.status === "shipped" && (
              <ActionButton
                action={markDeliveredAction}
                payload={{ orderId: order.id }}
                done="Marked delivered"
              >
                {t("Mark delivered")}
              </ActionButton>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-6">
          <Panel title={t("Items")}>
            <OrderLineList lines={order.lines} />
          </Panel>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title={t("Customer")}>
              <DetailList
                items={[
                  ["Email", order.email],
                  ["Phone", order.shippingAddress.phone ?? "—"],
                  [
                    "Delivery",
                    `${order.delivery.method === "express" ? "Express" : "Standard"}, ${t.money(order.delivery.cost)}`,
                  ],
                  ["Promo codes", order.promoCodes.join(", ") || "—"],
                ]}
              />
            </Panel>
            <Panel title={t("Addresses")}>
              <div className="grid gap-4 sm:grid-cols-2">
                <AddressBlock title={t("Ship to")} address={order.shippingAddress} />
                <AddressBlock title={t("Bill to")} address={order.billingAddress} />
              </div>
            </Panel>
          </div>

          <Panel title={t("Payments")}>
            <DataTable
              caption={t("Payments")}
              rows={order.payments}
              rowKey={(p) => `${p.provider}-${p.ref}`}
              empty={t("No payments recorded.")}
              columns={[
                { header: "Method", cell: (p) => t(PAYMENT_LABELS[p.provider]) ?? p.provider },
                {
                  header: "Reference",
                  cell: (p) => <span className="font-mono text-xs">{p.ref}</span>,
                },
                { header: "Status", cell: (p) => p.status },
                { header: "Amount", cell: (p) => t.money(p.amount), align: "right" },
              ]}
            />
          </Panel>

          {sellers.length > 0 && (
            <Panel title={t("Seller progress")}>
              <ul className="flex flex-col divide-y divide-line text-sm">
                {sellers.map((seller) => (
                  <li
                    key={seller.vendorId}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-medium">{seller.shopName}</span>
                      <span>{t(MERCHANT_STAGE_LABELS[seller.view.stage])}</span>
                    </div>
                    <p className="text-ink-soft">
                      {seller.view.lines.map((l) => l.name).join(", ")}
                      {seller.view.expectedTo && seller.view.stage !== "delivered"
                        ? ` · ${t("Expected delivery {date}", { date: t.date(seller.view.expectedTo) })}`
                        : ""}
                    </p>
                    {seller.view.history.length > 0 && (
                      <ol className="flex flex-col gap-1 text-xs text-ink-soft">
                        {seller.view.history.map((h, i) => (
                          <li key={i}>
                            {t.date(h.at, DATE_TIME)} ·{" "}
                            {h.expectedTo
                              ? t("Delivery date changed to {date}", { date: t.date(h.expectedTo) })
                              : t(MERCHANT_STAGE_LABELS[h.stage])}
                          </li>
                        ))}
                      </ol>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title={t("Shipments")}>
            <DataTable
              caption={t("Shipments")}
              rows={order.shipments}
              rowKey={(s) => s.id}
              empty={t("Nothing has shipped yet.")}
              columns={[
                { header: "Carrier", cell: (s) => s.carrier },
                {
                  header: "Tracking",
                  cell: (s) => <span className="font-mono text-xs">{s.trackingNumber}</span>,
                },
                { header: "Items", cell: (s) => s.skus.length },
                { header: "Status", cell: (s) => s.status.replace(/_/g, " ") },
                {
                  header: "Shipped",
                  cell: (s) => (s.shippedAt ? t.date(s.shippedAt, DATE_TIME) : "—"),
                },
              ]}
            />
            {can("fulfillment.write") && shippable && (
              <div className="mt-4 border-t border-line pt-4">
                <h3 className="mb-2 text-xs text-ink-soft">{t("Add a parcel")}</h3>
                <ActionForm
                  action={addShipmentAction}
                  payload={{ orderId: order.id }}
                  layout="inline"
                  submitLabel={t("Mark shipped")}
                  done="Shipment added"
                  fields={[
                    {
                      name: "carrier",
                      label: t("Carrier"),
                      type: "text",
                      required: true,
                      placeholder: "Bosta",
                    },
                    {
                      name: "trackingNumber",
                      label: t("Tracking number"),
                      type: "text",
                      required: true,
                    },
                    {
                      name: "skus",
                      label: t("SKUs in this parcel"),
                      type: "text",
                      hint: t("Leave empty when everything ships together"),
                    },
                  ]}
                />
              </div>
            )}
          </Panel>

          <Panel title={t("History")}>
            <ol className="flex flex-col gap-2">
              {order.statusHistory.map((h, i) => (
                <li key={`${h.status}-${i}`} className="flex flex-wrap gap-x-3">
                  <span className="w-36 text-ink-subtle">{t.date(h.at, DATE_TIME)}</span>
                  <span className="font-medium">{t(STATUS_LABELS[h.status])}</span>
                  {h.by && (
                    <span className="text-ink-soft">
                      {t("by {role}", { role: t(ROLE_LABELS[h.by.role]) })}
                    </span>
                  )}
                  {h.note && <span className="text-ink-soft">· {h.note}</span>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <aside className="flex flex-col gap-6">
          <OrderTotals order={order} />

          {can("orders.refund") &&
            refundable > 0 &&
            !["pending_payment", "cancelled"].includes(order.status) && (
              <Panel title={t("Refund")}>
                <p className="mb-3 text-ink-soft">
                  {t("{refundable} left to refund.", { refundable: t.money(refundable) })}
                  {!unlimited &&
                    t(" You can refund up to {value1} on this order.", {
                      value1: t.money(Math.min(refundable, agentRoom)),
                    })}
                </p>
                <ActionForm
                  action={refundOrderAction}
                  payload={{ orderId: order.id }}
                  submitLabel={t("Refund")}
                  done="Refunded"
                  confirm="Refund this amount to the customer?"
                  fields={[
                    {
                      name: "amount",
                      label: t("Amount (EGP)"),
                      type: "number",
                      step: "0.01",
                      required: true,
                    },
                    { name: "reason", label: t("Reason"), type: "text", required: true },
                  ]}
                />
              </Panel>
            )}

          {order.refunds.length > 0 && (
            <Panel title={t("Refunds")}>
              <ul className="flex flex-col gap-2">
                {order.refunds.map((r) => (
                  <li key={r.id}>
                    <span className="font-medium tabular-nums">{t.money(r.amount)}</span>{" "}
                    <span className="text-ink-soft">
                      {t.date(r.at, DATE_TIME)} · {r.reason}
                      {r.storeCredit ? t(" · store credit") : ""}
                      {r.manual
                        ? t(" · {value1} to pay back manually", { value1: t.money(r.manual) })
                        : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {returns.length > 0 && (
            <Panel title={t("Returns")}>
              <ul className="flex flex-col gap-2">
                {returns.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2">
                    {can("returns.read") ? (
                      <NextLink href={`/admin/returns/${r.id}`} className="underline">
                        {r.number}
                      </NextLink>
                    ) : (
                      r.number
                    )}
                    <ReturnStatusPill status={r.status} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {can("orders.write") && (
            <Panel title={t("Notes")}>
              {order.notes.length > 0 && (
                <ul className="mb-4 flex flex-col gap-3">
                  {order.notes.map((n, i) => (
                    <li key={i}>
                      <p>{n.text}</p>
                      <p className="text-xs text-ink-subtle">
                        {t(ROLE_LABELS[n.by.role])} · {t.date(n.at, DATE_TIME)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <ActionForm
                action={addOrderNoteAction}
                payload={{ orderId: order.id }}
                submitLabel={t("Add note")}
                done="Note added"
                fields={[
                  {
                    name: "text",
                    label: t("Internal note"),
                    type: "textarea",
                    rows: 2,
                    required: true,
                  },
                ]}
              />
            </Panel>
          )}

          {can("orders.write") && cancellable && (
            <Panel title={t("Change delivery address")}>
              <p className="mb-3 text-ink-soft">
                {t(
                  "For orders that haven't shipped, within the same delivery zone. The customer isn't emailed; let them know if they didn't ask for it.",
                )}
              </p>
              <ActionForm
                action={updateShippingAddressAction}
                payload={{ orderId: order.id, country: "EG" }}
                submitLabel={t("Save address")}
                done="Address updated"
                resetOnSuccess={false}
                fields={[
                  {
                    name: "firstName",
                    label: t("First name"),
                    type: "text",
                    required: true,
                    defaultValue: order.shippingAddress.firstName,
                  },
                  {
                    name: "lastName",
                    label: t("Last name"),
                    type: "text",
                    required: true,
                    defaultValue: order.shippingAddress.lastName,
                  },
                  {
                    name: "line1",
                    label: t("Address"),
                    type: "text",
                    required: true,
                    defaultValue: order.shippingAddress.line1,
                  },
                  {
                    name: "line2",
                    label: t("Apartment, floor (optional)"),
                    type: "text",
                    defaultValue: order.shippingAddress.line2 ?? "",
                  },
                  {
                    name: "city",
                    label: t("City"),
                    type: "text",
                    required: true,
                    defaultValue: order.shippingAddress.city,
                  },
                  {
                    name: "region",
                    label: t("Governorate"),
                    type: "select",
                    required: true,
                    defaultValue: order.shippingAddress.region,
                    options: GOVERNORATES.map((g) => ({ value: g.code, label: g.name })),
                  },
                  {
                    name: "postalCode",
                    label: t("Postal code (optional)"),
                    type: "text",
                    defaultValue: order.shippingAddress.postalCode ?? "",
                  },
                  {
                    name: "phone",
                    label: t("Mobile"),
                    type: "text",
                    required: true,
                    defaultValue: order.shippingAddress.phone,
                  },
                ]}
              />
            </Panel>
          )}

          {can("orders.cancel") && cancellable && (
            <Panel title={t("Cancel order")}>
              <p className="mb-3 text-ink-soft">
                {t("Puts the stock back and refunds anything already collected.")}
              </p>
              <ActionForm
                action={cancelOrderAction}
                payload={{ orderId: order.id }}
                submitLabel={t("Cancel order")}
                done="Order cancelled"
                confirm="Cancel this order? This can't be undone."
                fields={[{ name: "reason", label: t("Reason"), type: "text", required: true }]}
              />
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}

/** One order: everything about it, plus the actions the role allows. */
export default function Page(props: PageProps<"/[lang]/admin/orders/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <OrderDetail {...props} />
    </Suspense>
  );
}
