import { LOCALE } from "@/config/locale";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { OrderStatusPill } from "@/components/admin/status";
import { AdminPageHeader, DataTable, DetailList, Panel } from "@/components/admin/ui";
import { addCustomerNoteAction, adjustLoyaltyAction } from "@/lib/admin/ops-actions";
import { listCustomerNotes, listLoyaltyLedger } from "@/lib/admin/people-service";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission, ROLE_LABELS, type Permission } from "@/lib/auth/rbac";
import { getStoreSettings, getUserProfile } from "@/lib/data/admin-records";
import { listOrdersForUser } from "@/lib/data/orders";
import { TIER_NAMES, tierProgress } from "@/lib/loyalty/tiers";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Customer detail title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Customer") };
}

async function Customer({ params }: PageProps<"/[lang]/admin/customers/[uid]">) {
  const t = await getT();
  const session = await requirePagePermission("customers.read");
  const can = (p: Permission) => hasPermission(session.role, p);
  const { uid } = await params;
  const user = await getUserProfile(uid);
  if (!user) notFound();
  const [orders, notes, ledger, settings] = await Promise.all([
    listOrdersForUser(uid, { limit: 20 }),
    listCustomerNotes(uid),
    user.loyalty ? listLoyaltyLedger(uid) : Promise.resolve([]),
    getStoreSettings(),
  ]);
  const progress = user.loyalty
    ? tierProgress(user.loyalty.periodSpend, settings.loyalty.tierThresholds)
    : null;
  const lifetime = orders.items
    .filter((o) => !["cancelled", "pending_payment"].includes(o.status))
    .reduce((sum, o) => sum + o.totals.total, 0);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow={
          <NextLink href="/admin/customers" className="underline">
            Customers
          </NextLink>
        }
        title={`${user.firstName} ${user.lastName}`}
        description={t("{email} · {value2} · joined {value3}", {
          email: user.email,
          value2: t(ROLE_LABELS[user.role]),
          value3: t.date(user.createdAt),
        })}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-6">
          <Panel
            title={t("Orders ({length}{value2})", {
              length: orders.items.length,
              value2: orders.nextCursor ? "+" : "",
            })}
          >
            <DataTable
              caption={t("Orders")}
              rows={orders.items}
              rowKey={(o) => o.id}
              empty={t("No orders yet.")}
              columns={[
                {
                  header: "Order",
                  cell: (o) =>
                    can("orders.read") ? (
                      <NextLink href={`/admin/orders/${o.id}`} className="underline">
                        {o.number}
                      </NextLink>
                    ) : (
                      o.number
                    ),
                },
                { header: "Placed", cell: (o) => t.date(o.placedAt) },
                { header: "Total", cell: (o) => t.money(o.totals.total), align: "right" },
                { header: "Status", cell: (o) => <OrderStatusPill status={o.status} /> },
              ]}
            />
          </Panel>
          {user.loyalty && (
            <Panel title={t("Rewards history")}>
              <DataTable
                caption={t("Rewards points history")}
                rows={ledger}
                rowKey={(e) => e.id}
                empty={t("No points activity yet.")}
                columns={[
                  { header: "When", cell: (e) => t.date(e.at, DATE_TIME) },
                  { header: "Type", cell: (e) => e.type },
                  { header: "Detail", cell: (e) => e.reason ?? "—" },
                  {
                    header: "Points",
                    cell: (e) => (e.points > 0 ? `+${e.points}` : e.points),
                    align: "right",
                  },
                  { header: "Balance", cell: (e) => e.balance, align: "right" },
                ]}
              />
            </Panel>
          )}
        </div>
        <aside className="flex flex-col gap-6">
          <Panel title={t("Profile")}>
            <DetailList
              items={[
                ["Phone", user.phone ?? "—"],
                ["Spend (last 20 orders)", t.money(lifetime)],
                ["Marketing email", user.preferences.marketingEmail ? "Yes" : "No"],
                ["Fit", user.preferences.fitFamily ?? "—"],
                ["Account", user.disabled ? "Disabled" : "Active"],
              ]}
            />
          </Panel>
          {user.loyalty && progress && (
            <Panel title={t("Rewards")}>
              <DetailList
                items={[
                  ["Tier", t(TIER_NAMES[user.loyalty.tier])],
                  ["Points", user.loyalty.points.toLocaleString(LOCALE)],
                  ["Spend this period", t.money(user.loyalty.periodSpend)],
                  [
                    "Next tier",
                    progress.next
                      ? `${t(TIER_NAMES[progress.next])} in ${t.money(progress.remaining)}`
                      : "Top tier",
                  ],
                ]}
              />
              {can("loyalty.adjust") && (
                <div className="mt-4 border-t border-line pt-4">
                  <ActionForm
                    action={adjustLoyaltyAction}
                    payload={{ uid }}
                    submitLabel={t("Adjust points")}
                    done="Points updated"
                    fields={[
                      {
                        name: "points",
                        label: t("Points"),
                        type: "number",
                        required: true,
                        hint: t("Positive to add, negative to remove"),
                      },
                      { name: "reason", label: t("Reason"), type: "text", required: true },
                    ]}
                  />
                </div>
              )}
            </Panel>
          )}
          <Panel title={t("Notes")}>
            {notes.length > 0 && (
              <ul className="mb-4 flex flex-col gap-3">
                {notes.map((n) => (
                  <li key={n.id}>
                    <p>{n.text}</p>
                    <p className="text-xs text-ink-subtle">
                      {t(ROLE_LABELS[n.byRole])} · {t.date(n.at, DATE_TIME)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {can("customers.write") ? (
              <ActionForm
                action={addCustomerNoteAction}
                payload={{ uid }}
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
            ) : (
              notes.length === 0 && <p className="text-ink-soft">{t("No notes.")}</p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}

/** One customer: orders, rewards, profile and notes. */
export default function Page(props: PageProps<"/[lang]/admin/customers/[uid]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Customer {...props} />
    </Suspense>
  );
}
