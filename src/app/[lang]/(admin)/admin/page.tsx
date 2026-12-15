import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { SalesChart } from "@/components/analytics/SalesChart";
import { AdminPageHeader, DataTable, Panel, StatCard } from "@/components/admin/ui";
import { getQueueCounts, listLowStock, listRecentOrders } from "@/lib/admin/dashboard";
import { summariseSales } from "@/lib/admin/metrics";
import { brand } from "@/config/brand";
import { countFailedEmails } from "@/lib/email/send";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission } from "@/lib/auth/rbac";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

/** Dashboard title. */
export const metadata: Metadata = { title: { absolute: `Dashboard · ${brand.name} back office` } };

async function Dashboard() {
  const t = await getT();
  await connection();
  const session = await requirePagePermission("admin.access");
  const can = (p: Parameters<typeof hasPermission>[1]) => hasPermission(session.role, p);
  const showSales = can("reports.read") || can("orders.read");

  const [orders, lowStock, queues, failedEmails] = await Promise.all([
    showSales ? listRecentOrders(30) : Promise.resolve([]),
    can("inventory.read") ? listLowStock(8) : Promise.resolve([]),
    getQueueCounts(),
    // Email delivery problems are for the platform owner only.
    session.role === "super_admin" ? countFailedEmails().catch(() => 0) : Promise.resolve(0),
  ]);
  const sales = summariseSales(orders, new Date(), 30);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("Dashboard")}
        description={t("The last 30 days and the work waiting for you.")}
      />

      {failedEmails > 0 && (
        <div role="alert" className="border border-sale bg-surface p-4 text-sm">
          <p className="font-medium text-sale">
            {t("{count} emails couldn't be sent", { count: failedEmails })}
          </p>
          <p className="mt-1 text-ink-soft">
            {t(
              "Our email provider is refusing mail. Check that the texora.io domain shows Verified in Resend (its DNS records at Hostinger). Waiting emails are sent again automatically once it works.",
            )}
          </p>
        </div>
      )}

      {showSales && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={t("Revenue")}
            value={t.money(sales.revenue)}
            hint={t("Net of refunds")}
          />
          <StatCard label={t("Orders")} value={sales.orders} href="/admin/orders" />
          <StatCard label={t("Average order")} value={t.money(sales.averageOrderValue)} />
          <StatCard
            label={t("Conversion")}
            value="—"
            hint={t("Needs the analytics integration (Phase 9)")}
          />
        </div>
      )}

      {can("merchants.review") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard
            label={t("Merchant shops to review")}
            value={queues.shopsToReview}
            href="/admin/merchants?status=pending_review"
            hint={queues.shopsToReview ? t("Waiting for approval") : t("Nothing waiting")}
          />
          <StatCard
            label={t("Merchant products to review")}
            value={queues.productsToReview}
            href="/admin/merchants/products"
            hint={queues.productsToReview ? t("Waiting for approval") : t("Nothing waiting")}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {can("fulfillment.write") && (
          <StatCard label={t("To ship")} value={queues.ordersToShip} href="/admin/fulfillment" />
        )}
        {can("returns.read") && (
          <StatCard
            label={t("Returns open")}
            value={queues.returnsToProcess}
            href="/admin/returns"
          />
        )}
        {can("reviews.moderate") && (
          <StatCard
            label={t("Reviews to moderate")}
            value={queues.reviewsPending}
            href="/admin/reviews"
          />
        )}
        {can("pricing.approve") && (
          <StatCard
            label={t("Price changes to approve")}
            value={queues.priceRequestsPending}
            href="/admin/pricing"
          />
        )}
        {can("customers.read") && (
          <StatCard label={t("Customer messages")} value={queues.contactRequestsOpen} />
        )}
      </div>

      {showSales && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel title={t("Revenue per day")}>
            <SalesChart data={sales.daily} caption={t("Revenue per day")} />
          </Panel>
          <Panel title={t("Top products")}>
            <DataTable
              caption={t("Top products by units sold")}
              rows={sales.topProducts}
              rowKey={(p) => p.productId}
              empty={t("No sales yet in this period.")}
              columns={[
                {
                  header: "Product",
                  cell: (p) =>
                    can("catalog.read_drafts") ? (
                      <NextLink href={`/admin/catalog/${p.productId}`} className="underline">
                        {p.name}
                      </NextLink>
                    ) : (
                      p.name
                    ),
                },
                { header: "Units", cell: (p) => p.units, align: "right" },
                { header: "Revenue", cell: (p) => t.money(p.revenue), align: "right" },
              ]}
            />
          </Panel>
        </div>
      )}

      {can("inventory.read") && (
        <Panel
          title={t("Low stock online")}
          actions={
            <NextLink href="/admin/inventory?low=1" className="text-xs underline">
              {t("All low stock")}
            </NextLink>
          }
        >
          <DataTable
            caption={t("SKUs at or below their low-stock threshold")}
            rows={lowStock}
            rowKey={(v) => v.sku}
            empty={t("Nothing is running low.")}
            columns={[
              { header: "SKU", cell: (v) => <span className="font-mono text-xs">{v.sku}</span> },
              { header: "Product", cell: (v) => v.productName },
              {
                header: "Colour / size",
                cell: (v) => `${v.color} / ${v.size.replace("x", " × ")}`,
              },
              { header: "Online", cell: (v) => v.online, align: "right" },
              { header: "Threshold", cell: (v) => v.threshold, align: "right" },
            ]}
          />
        </Panel>
      )}
    </div>
  );
}

/** Back office home: sales KPIs and chart, work queues and low stock, by permission. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Dashboard />
    </Suspense>
  );
}
