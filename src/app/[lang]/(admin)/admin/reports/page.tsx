import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminPageHeader, DataTable, Panel, StatCard } from "@/components/admin/ui";
import { Delta, PeriodTabs, ShareBars } from "@/components/analytics/parts";
import { SalesChart } from "@/components/analytics/SalesChart";
import { brand } from "@/config/brand";
import { MERCHANT_FEES } from "@/config/merchant";
import { HOUSE, change, parsePeriod, type Period } from "@/lib/analytics/core";
import { analyticsLabels } from "@/lib/analytics/labels";
import { getMarketplaceAnalytics } from "@/lib/analytics/service";
import { requirePagePermission } from "@/lib/auth/guard";
import { Link as NextLink } from "@/i18n/client";
import { getLocale, getT } from "@/i18n/server";

export const metadata: Metadata = {
  title: { absolute: `Marketplace analytics · ${brand.name} back office` },
};

const pct = (share: number) => `${Math.round(share * 100)}%`;

async function Reports({
  params,
}: {
  params: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const days: Period = parsePeriod((await params).days);
  await requirePagePermission("reports.read");
  const t = await getT();
  const locale = await getLocale();
  const [{ data, shops }, label] = await Promise.all([
    getMarketplaceAnalytics(days),
    analyticsLabels(locale, t),
  ]);
  const { totals, previous } = data;
  const shopName = (vendorId: string) =>
    vendorId === HOUSE ? brand.name : (shops.get(vendorId)?.name ?? t("Deleted shop"));

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("Marketplace analytics")}
        description={t("Sales across every shop in the last {days} days.", { days })}
        actions={<PeriodTabs base="/admin/reports" days={days} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label={t("Net sales")}
          value={t.money(totals.net)}
          hint={<Delta value={change(totals.net, previous.net)} days={days} />}
        />
        <StatCard
          label={t("Commission earned")}
          value={t.money(data.commission)}
          hint={t("{percent}% of merchants' net sales", {
            percent: MERCHANT_FEES.commissionPercent,
          })}
        />
        <StatCard
          label={t("Orders")}
          value={t.number(totals.orders)}
          hint={<Delta value={change(totals.orders, previous.orders)} days={days} />}
        />
        <StatCard label={t("Average order")} value={t.money(totals.averageOrder)} />
        <StatCard label={t("Merchants with sales")} value={t.number(data.sellingMerchants)} />
        <StatCard
          label={t("Returned")}
          value={pct(totals.returnRate)}
          hint={t("{refunded} refunded", { refunded: t.money(totals.refunded) })}
        />
      </div>

      <Panel title={t("Sales per day")}>
        <SalesChart data={data.daily} caption={t("Net sales per day")} />
      </Panel>

      <Panel title={t("Merchants")}>
        <DataTable
          caption={t("Sales per merchant")}
          rows={data.merchants}
          rowKey={(m) => m.vendorId}
          empty={t("No sales yet in this period.")}
          columns={[
            {
              header: "Shop",
              className: "min-w-40",
              cell: (m) => {
                const shop = shops.get(m.vendorId);
                return shop ? (
                  <NextLink href={`/admin/merchants/${shop.id}`} className="underline">
                    {shop.name}
                  </NextLink>
                ) : (
                  shopName(m.vendorId)
                );
              },
            },
            { header: "Orders", align: "right", cell: (m) => t.number(m.totals.orders) },
            { header: "Items sold", align: "right", cell: (m) => t.number(m.totals.units) },
            { header: "Net sales", align: "right", cell: (m) => t.money(m.totals.net) },
            {
              header: "Growth",
              align: "right",
              cell: (m) =>
                m.growth === null
                  ? t("New")
                  : `${m.growth > 0 ? "+" : ""}${t.number(Math.round(m.growth * 100))}%`,
            },
            { header: "Commission", align: "right", cell: (m) => t.money(m.commission) },
            { header: "Returned", align: "right", cell: (m) => pct(m.totals.returnRate) },
          ]}
        />
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title={t("Categories")}>
          <DataTable
            caption={t("Sales per category")}
            rows={data.categories}
            rowKey={(c) => c.key || "other"}
            empty={t("No sales yet in this period.")}
            columns={[
              { header: "Category", className: "min-w-40", cell: (c) => label.category(c.key) },
              { header: "Items sold", align: "right", cell: (c) => t.number(c.units) },
              { header: "Net sales", align: "right", cell: (c) => t.money(c.revenue) },
              { header: "Share", align: "right", cell: (c) => pct(c.share) },
            ]}
          />
        </Panel>
        <Panel title={t("Top products")}>
          <DataTable
            caption={t("Top products by units sold")}
            rows={data.products}
            rowKey={(p) => p.key}
            empty={t("No sales yet in this period.")}
            columns={[
              {
                header: "Product",
                className: "min-w-40",
                cell: (p) => (
                  <NextLink href={`/admin/catalog/${p.key}`} className="underline">
                    {label.product(p.key, p.label)}
                  </NextLink>
                ),
              },
              { header: "Units", align: "right", cell: (p) => t.number(p.units) },
              { header: "Net sales", align: "right", cell: (p) => t.money(p.revenue) },
            ]}
          />
        </Panel>
        <Panel title={t("Where shoppers are")}>
          <ShareBars
            rows={data.regions.map((r) => ({
              key: r.key,
              label: label.region(r.key),
              share: r.share,
              value: t.money(r.revenue),
            }))}
            empty={t("No sales yet in this period.")}
          />
        </Panel>
        <Panel title={t("Why items came back")}>
          <ShareBars
            rows={data.returnReasons.map((r) => ({
              key: r.reason,
              label: label.reason(r.reason),
              share: totals.returnedUnits > 0 ? r.units / totals.returnedUnits : 0,
              value: t.number(r.units),
            }))}
            empty={t("No returns in this period.")}
          />
        </Panel>
      </div>
    </div>
  );
}

/** Sales across the marketplace, per merchant and category, for the Texora team. */
export default function Page({ searchParams }: PageProps<"/[lang]/admin/reports">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Reports params={searchParams} />
    </Suspense>
  );
}
