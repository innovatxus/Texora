import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { ReturnStatusPill } from "@/components/admin/status";
import {
  AdminField,
  AdminPageHeader,
  adminControl,
  CursorPagination,
  DataTable,
  FilterBar,
} from "@/components/admin/ui";
import { listReturns } from "@/lib/admin/sales-queries";
import { requirePagePermission } from "@/lib/auth/guard";
import { RETURN_STATUS_LABELS } from "@/lib/returns/policy";
import { RETURN_STATUSES } from "@/lib/validation";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Returns queue title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Returns") };
}

const param = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

async function Returns({ searchParams }: PageProps<"/[lang]/admin/returns">) {
  const t = await getT();
  await connection();
  await requirePagePermission("returns.read");
  const sp = await searchParams;
  const filters = { status: param(sp.status), cursor: param(sp.cursor) };
  const page = await listReturns(filters.status, filters.cursor);
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t("Returns")}
        description={t("Approve, receive, inspect and refund returns.")}
      />
      <FilterBar action="/admin/returns">
        <AdminField label={t("Status")}>
          <select name="status" defaultValue={filters.status ?? ""} className={adminControl}>
            <option value="">{t("All statuses")}</option>
            {RETURN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(RETURN_STATUS_LABELS[s])}
              </option>
            ))}
          </select>
        </AdminField>
      </FilterBar>
      <DataTable
        caption={t("Returns")}
        rows={page.items}
        rowKey={(r) => r.id}
        empty={t("No returns match.")}
        columns={[
          {
            header: "Return",
            cell: (r) => (
              <NextLink href={`/admin/returns/${r.id}`} className="font-medium underline">
                {r.number}
              </NextLink>
            ),
          },
          { header: "Requested", cell: (r) => t.date(r.createdAt, DATE_TIME) },
          { header: "Customer", cell: (r) => r.email },
          {
            header: "Method",
            cell: (r) => (r.method === "mail" ? "Courier collection" : "In store"),
          },
          {
            header: "Refund to",
            cell: (r) => (r.refundTo === "store_credit" ? "Store credit" : "Original"),
          },
          {
            header: "Amount",
            cell: (r) => t.money(r.refundAmount ?? r.refundEstimate),
            align: "right",
          },
          { header: "Status", cell: (r) => <ReturnStatusPill status={r.status} /> },
        ]}
      />
      <CursorPagination
        basePath="/admin/returns"
        params={filters}
        nextCursor={page.nextCursor}
        hasPrevious={Boolean(filters.cursor)}
      />
    </div>
  );
}

/** Returns queue with a status filter. */
export default function Page(props: PageProps<"/[lang]/admin/returns">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Returns {...props} />
    </Suspense>
  );
}
