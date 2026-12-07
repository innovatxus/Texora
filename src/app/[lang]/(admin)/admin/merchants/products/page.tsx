import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { requirePagePermission } from "@/lib/auth/guard";
import { listProductsInReview } from "@/lib/merchant/publishing/publish";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Product reviews") };
}

async function Queue() {
  const t = await getT();
  await requirePagePermission("merchants.review");
  const queue = await listProductsInReview();
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t("Product reviews")}
        description={t(
          "Products from standard merchants wait here before going live. Trusted merchants publish directly.",
        )}
      />
      <DataTable
        caption={t("Products waiting for review")}
        rows={queue}
        rowKey={(row) => row.draft.id}
        empty={t("Nothing waiting for review.")}
        columns={[
          {
            header: "Product",
            cell: (row) => (
              <NextLink
                href={`/admin/merchants/products/${row.draft.id}`}
                className="font-medium underline"
              >
                {row.draft.summary?.name ?? t("Untitled")}
              </NextLink>
            ),
          },
          { header: "Shop", cell: (row) => row.shopName },
          { header: "Variants", cell: (row) => row.draft.summary?.variants ?? 0, align: "right" },
          {
            header: "From",
            cell: (row) =>
              typeof row.draft.summary?.priceMin === "number"
                ? t.money(row.draft.summary.priceMin)
                : "—",
            align: "right",
          },
          { header: "Submitted", cell: (row) => t.date(row.draft.updatedAt, DATE_TIME) },
        ]}
      />
    </div>
  );
}

/** Queue of merchant products waiting for review. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Queue />
    </Suspense>
  );
}
