import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { CsvImportForm } from "@/components/admin/CsvImportForm";
import { ProductBulkTable, type ProductRow } from "@/components/admin/ProductBulkTable";
import { AdminField, AdminPageHeader, adminControl, FilterBar, Panel } from "@/components/admin/ui";
import { listAllProducts } from "@/lib/admin/catalog-service";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission } from "@/lib/auth/rbac";
import { DEPARTMENT_LABELS } from "@/config/departments";
import { DEPARTMENTS } from "@/lib/validation";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

/** Products list title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Products") };
}

const param = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
const PAGE_SIZE = 50;

async function Catalog({ searchParams }: PageProps<"/[lang]/admin/catalog">) {
  const t = await getT();
  await connection();
  const session = await requirePagePermission("catalog.read_drafts");
  const sp = await searchParams;
  const q = param(sp.q)?.trim().toLowerCase() ?? "";
  const status = param(sp.status);
  const department = param(sp.department);
  const page = Math.max(1, Number(param(sp.page) ?? 1) || 1);

  const matches = (await listAllProducts()).filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)) &&
      (!status || p.status === status) &&
      (!department || p.department === department),
  );
  const shown = matches.slice(0, page * PAGE_SIZE);
  const rows: ProductRow[] = shown.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    status: p.status,
    category: p.categoryPath.join(" / "),
    colors: p.colors.length,
    price:
      p.priceRange.min === p.priceRange.max
        ? t.money(p.priceRange.min)
        : `${t.money(p.priceRange.min)} – ${t.money(p.priceRange.max)}`,
  }));
  const more = new URLSearchParams(
    Object.entries({ q, status, department, page: String(page + 1) }).filter(
      (e): e is [string, string] => Boolean(e[1]),
    ),
  );

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t("Products")}
        description={t("{length} products", { length: matches.length })}
        actions={
          // A GET form, not a link: it downloads a file and must never be prefetched.
          <form action="/api/admin/catalog/export" method="get">
            <button
              type="submit"
              className="inline-flex h-10 items-center border border-ink px-4 text-label hover:bg-ink hover:text-surface"
            >
              {t("Export CSV")}
            </button>
          </form>
        }
      />
      <FilterBar action="/admin/catalog">
        <AdminField label={t("Name or id")}>
          <input name="q" defaultValue={q} className={`${adminControl} w-56`} />
        </AdminField>
        <AdminField label={t("Status")}>
          <select name="status" defaultValue={status ?? ""} className={adminControl}>
            <option value="">{t("All")}</option>
            {["draft", "scheduled", "live", "archived"].map((s) => (
              <option key={s} value={s}>
                {t(s.charAt(0).toUpperCase() + s.slice(1))}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label={t("Department")}>
          <select name="department" defaultValue={department ?? ""} className={adminControl}>
            <option value="">{t("All")}</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {t(DEPARTMENT_LABELS[d])}
              </option>
            ))}
          </select>
        </AdminField>
      </FilterBar>
      <ProductBulkTable rows={rows} canPublish={hasPermission(session.role, "catalog.publish")} />
      {shown.length < matches.length && (
        <NextLink href={`/admin/catalog?${more}`} className="self-center text-sm underline">
          {t("Show more ({count} left)", { count: matches.length - shown.length })}
        </NextLink>
      )}
      {hasPermission(session.role, "catalog.write") && (
        <Panel title={t("Import from CSV")}>
          <CsvImportForm />
        </Panel>
      )}
    </div>
  );
}

/** Products: search, filters, bulk status changes and CSV import/export. */
export default function Page(props: PageProps<"/[lang]/admin/catalog">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Catalog {...props} />
    </Suspense>
  );
}
