import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { TranslateToArabic } from "@/components/admin/TranslateToArabic";
import { AdminPageHeader, DataTable, StatusPill } from "@/components/admin/ui";
import { listPages } from "@/lib/admin/site-service";
import { requirePagePermission } from "@/lib/auth/guard";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Content title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Content") };
}

/** Storefront URL for a CMS page slug ("home" is the home page). */
const pageUrl = (slug: string) => (slug === "home" ? "/" : `/${slug}`);

async function Content() {
  const t = await getT();
  await requirePagePermission("content.write");
  const pages = await listPages();
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t("Content")}
        description={t(
          "Home and landing pages are built from modules you can schedule and target.",
        )}
      />
      <DataTable
        caption={t("Pages")}
        rows={pages}
        rowKey={(p) => p.slug}
        columns={[
          {
            header: "Page",
            cell: (p) => (
              <NextLink href={`/admin/content/${p.slug}`} className="font-medium underline">
                {t(p.title)}
              </NextLink>
            ),
          },
          {
            header: "URL",
            cell: (p) => <span className="font-mono text-xs">{pageUrl(p.slug)}</span>,
          },
          { header: "Modules", cell: (p) => p.modules.length, align: "right" },
          { header: "Updated", cell: (p) => t.date(p.updatedAt, DATE_TIME) },
          {
            header: "Status",
            cell: (p) => (
              <StatusPill tone={p.status === "live" ? "success" : "neutral"}>{p.status}</StatusPill>
            ),
          },
        ]}
      />
      <TranslateToArabic />
    </div>
  );
}

/** CMS pages list. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Content />
    </Suspense>
  );
}
