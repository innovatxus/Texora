import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import {
  AdminField,
  AdminPageHeader,
  adminControl,
  DataTable,
  FilterBar,
} from "@/components/admin/ui";
import { searchUsers } from "@/lib/admin/people-service";
import { requirePagePermission } from "@/lib/auth/guard";
import { TIER_NAMES } from "@/lib/loyalty/tiers";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

/** Customers title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Customers") };
}

const param = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

async function Customers({ searchParams }: PageProps<"/[lang]/admin/customers">) {
  const t = await getT();
  await requirePagePermission("customers.read");
  const q = param((await searchParams).q);
  const customers = await searchUsers({ q, staff: false });
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t("Customers")}
        description={t("Find a customer by email or name.")}
      />
      <FilterBar action="/admin/customers">
        <AdminField label={t("Email or name")}>
          <input name="q" defaultValue={q} className={`${adminControl} w-64 max-w-full`} />
        </AdminField>
      </FilterBar>
      <DataTable
        caption={t("Customers")}
        rows={customers.slice(0, 100)}
        rowKey={(u) => u.uid}
        empty={t("No customers match.")}
        columns={[
          {
            header: "Customer",
            cell: (u) => (
              <NextLink href={`/admin/customers/${u.uid}`} className="font-medium underline">
                {u.firstName} {u.lastName}
              </NextLink>
            ),
          },
          { header: "Email", cell: (u) => u.email },
          {
            header: "Rewards",
            cell: (u) =>
              u.loyalty ? `${t(TIER_NAMES[u.loyalty.tier])} · ${u.loyalty.points} pts` : "—",
          },
          { header: "Joined", cell: (u) => t.date(u.createdAt) },
          { header: "Status", cell: (u) => (u.disabled ? "Disabled" : "Active") },
        ]}
      />
    </div>
  );
}

/** Customer search. */
export default function Page(props: PageProps<"/[lang]/admin/customers">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Customers {...props} />
    </Suspense>
  );
}
