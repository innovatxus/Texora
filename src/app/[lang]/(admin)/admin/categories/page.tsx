import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminPageHeader, Panel, StatusPill } from "@/components/admin/ui";
import { listAllCategories } from "@/lib/admin/catalog-service";
import { requirePagePermission } from "@/lib/auth/guard";
import { DEPARTMENTS } from "@/lib/validation";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

/** Categories title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Categories") };
}

async function Categories() {
  const t = await getT();
  await requirePagePermission("merch.write");
  const categories = await listAllCategories();
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t("Categories")}
        description={t("Edit names, menu order and visibility, and pin, boost or bury products.")}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {DEPARTMENTS.map((department) => {
          const root = categories.find((c) => c.department === department && c.parentId === null);
          const children = categories.filter(
            (c) => c.department === department && c.parentId !== null,
          );
          return (
            <Panel key={department} title={t(root?.name ?? department)}>
              <ul className="flex flex-col divide-y divide-line">
                {[...(root ? [root] : []), ...children].map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-3 py-2"
                    style={{ paddingLeft: `${(c.path.length - 1) * 1.25}rem` }}
                  >
                    <NextLink href={`/admin/categories/${c.id}`} className="underline">
                      {t(c.name)}
                    </NextLink>
                    <span className="flex items-center gap-3 text-xs text-ink-soft">
                      {c.merchRules.pinned.length > 0 &&
                        t("{length} pinned", { length: c.merchRules.pinned.length })}
                      <StatusPill tone={c.status === "live" ? "success" : "neutral"}>
                        {c.status}
                      </StatusPill>
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

/** Category tree for every department. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Categories />
    </Suspense>
  );
}
