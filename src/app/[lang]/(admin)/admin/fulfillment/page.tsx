import { governorateName } from "@/config/locale";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ActionButton } from "@/components/admin/ActionButton";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { OrderStatusPill } from "@/components/admin/status";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { markProcessingAction } from "@/lib/admin/sales-actions";
import { listOrdersToShip } from "@/lib/admin/sales-queries";
import { requirePagePermission } from "@/lib/auth/guard";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Fulfilment queue title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Fulfilment") };
}

async function Queue() {
  const t = await getT();
  await connection();
  await requirePagePermission("fulfillment.write");
  const orders = await listOrdersToShip();
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t("Fulfilment")}
        description={t("Orders waiting to ship, oldest first. Add parcels from the order page.")}
      />
      <DataTable
        caption={t("Orders waiting to ship")}
        rows={orders}
        rowKey={(o) => o.id}
        empty={t("Everything has shipped.")}
        columns={[
          {
            header: "Order",
            cell: (o) => (
              <NextLink href={`/admin/orders/${o.id}`} className="font-medium underline">
                {o.number}
              </NextLink>
            ),
          },
          { header: "Placed", cell: (o) => t.date(o.placedAt, DATE_TIME) },
          {
            header: "Delivery",
            cell: (o) => (o.delivery.method === "express" ? "Express" : "Standard"),
          },
          {
            header: "Ship to",
            cell: (o) => `${o.shippingAddress.city}, ${governorateName(o.shippingAddress.region)}`,
          },
          {
            header: "Units",
            cell: (o) => o.lines.reduce((n, l) => n + l.quantity, 0),
            align: "right",
          },
          { header: "Status", cell: (o) => <OrderStatusPill status={o.status} /> },
          {
            header: "Action",
            cell: (o) =>
              o.status === "placed" ? (
                <ActionButton action={markProcessingAction} payload={{ orderId: o.id }}>
                  {t("Start preparing")}
                </ActionButton>
              ) : (
                <NextLink href={`/admin/orders/${o.id}`} className="underline">
                  {t("Add parcel")}
                </NextLink>
              ),
          },
        ]}
      />
    </div>
  );
}

/** Fulfilment: the queue of orders to pick, pack and ship. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Queue />
    </Suspense>
  );
}
