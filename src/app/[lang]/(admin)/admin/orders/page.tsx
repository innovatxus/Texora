import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { OrderStatusPill } from "@/components/admin/status";
import {
  AdminField,
  AdminPageHeader,
  adminControl,
  CursorPagination,
  DataTable,
  FilterBar,
} from "@/components/admin/ui";
import { searchOrders } from "@/lib/admin/sales-queries";
import { requirePagePermission } from "@/lib/auth/guard";
import { STATUS_LABELS } from "@/lib/orders/tracking";
import { ORDER_STATUSES } from "@/lib/validation";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Orders list title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Orders") };
}

const param = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

async function Orders({ searchParams }: PageProps<"/[lang]/admin/orders">) {
  const t = await getT();
  await connection();
  await requirePagePermission("orders.read");
  const sp = await searchParams;
  const filters = { q: param(sp.q), status: param(sp.status), cursor: param(sp.cursor) };
  const page = await searchOrders(filters);

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t("Orders")}
        description={t("Search by order number or customer email.")}
      />
      <FilterBar action="/admin/orders">
        <AdminField label={t("Order number or email")}>
          <input name="q" defaultValue={filters.q} className={`${adminControl} w-64 max-w-full`} />
        </AdminField>
        <AdminField label={t("Status")}>
          <select name="status" defaultValue={filters.status ?? ""} className={adminControl}>
            <option value="">{t("All statuses")}</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(STATUS_LABELS[s])}
              </option>
            ))}
          </select>
        </AdminField>
      </FilterBar>
      <DataTable
        caption={t("Orders")}
        rows={page.items}
        rowKey={(o) => o.id}
        empty={t("No orders match.")}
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
          { header: "Customer", cell: (o) => o.email },
          {
            header: "Items",
            cell: (o) => o.lines.reduce((n, l) => n + l.quantity, 0),
            align: "right",
          },
          { header: "Total", cell: (o) => t.money(o.totals.total), align: "right" },
          { header: "Status", cell: (o) => <OrderStatusPill status={o.status} /> },
        ]}
      />
      <CursorPagination
        basePath="/admin/orders"
        params={filters}
        nextCursor={page.nextCursor}
        hasPrevious={Boolean(filters.cursor)}
      />
    </div>
  );
}

/** Orders: search, status filter and pagination. */
export default function Page(props: PageProps<"/[lang]/admin/orders">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Orders {...props} />
    </Suspense>
  );
}
