import type { Metadata } from "next";
import { Block, Delta, Figure, PeriodTabs, ShareBars } from "@/components/analytics/parts";
import { SalesChart } from "@/components/analytics/SalesChart";
import { MERCHANT_FEES } from "@/config/merchant";
import {
  MARKET_MIN_SHOPS,
  PRICE_BANDS,
  change,
  parsePeriod,
  type MarketCategory,
} from "@/lib/analytics/core";
import { analyticsLabels } from "@/lib/analytics/labels";
import { getMarketAnalytics, getRestockDemand, getShopAnalytics } from "@/lib/analytics/service";
import { getMerchantContext } from "@/lib/merchant/context";
import { getLocale, getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Analytics") };
}

const pct = (share: number) => `${Math.round(share * 100)}%`;

/**
 * A merchant's own sales (their lines only), what shoppers wait for, and the
 * anonymised market: shares and medians across shops, never another shop's
 * name or figures.
 */
export default async function Page({ searchParams }: PageProps<"/[lang]/merchant/analytics">) {
  const t = await getT();
  const locale = await getLocale();
  const { session } = await getMerchantContext();
  const days = parsePeriod((await searchParams).days);
  const [shop, market, restock, label] = await Promise.all([
    getShopAnalytics(session.vendorId, days),
    getMarketAnalytics(days),
    getRestockDemand(session.vendorId),
    analyticsLabels(locale, t),
  ]);
  const { totals, previous } = shop;
  const bandLabel = (i: number) => {
    const egp = (cents: number | undefined) => t.number((cents ?? 0) / 100);
    if (i === 0) return t("Under EGP {amount}", { amount: egp(PRICE_BANDS[0]) });
    if (i === PRICE_BANDS.length)
      return t("EGP {amount} and up", { amount: egp(PRICE_BANDS.at(-1)) });
    return t("EGP {from}–{to}", { from: egp(PRICE_BANDS[i - 1]), to: egp(PRICE_BANDS[i]) });
  };

  // The market in the merchant's own categories, beside their own numbers.
  const ownCategories = new Map(shop.categories.map((c) => [c.key, c]));
  const marketByKey = new Map(market.categories.map((c) => [c.key, c]));
  const yours: MarketCategory[] = shop.categories
    .map((c) => marketByKey.get(c.key))
    .filter((c): c is MarketCategory => !!c);
  const focus = yours[0] ?? market.categories[0];

  return (
    <div className="flex max-w-6xl flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">{t("Analytics")}</h1>
          <p className="mt-2 text-sm text-ink-soft">
            {t("Your shop's sales in the last {days} days, and how the market is moving.", {
              days,
            })}
          </p>
        </div>
        <PeriodTabs base="/merchant/analytics" days={days} />
      </div>

      <section aria-labelledby="your-sales" className="flex flex-col gap-4">
        <h2 id="your-sales" className="font-display text-2xl">
          {t("Your sales")}
        </h2>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Figure
            label={t("Net sales")}
            value={t.money(totals.net)}
            hint={<Delta value={change(totals.net, previous.net)} days={days} />}
          />
          <Figure
            label={t("Orders")}
            value={t.number(totals.orders)}
            hint={<Delta value={change(totals.orders, previous.orders)} days={days} />}
          />
          <Figure
            label={t("Items sold")}
            value={t.number(totals.units)}
            hint={<Delta value={change(totals.units, previous.units)} days={days} />}
          />
          <Figure label={t("Average order")} value={t.money(totals.averageOrder)} />
          <Figure
            label={t("Returned")}
            value={pct(totals.returnRate)}
            hint={
              <span className="text-ink-soft">
                {t.plural(
                  totals.returnedUnits,
                  "{count} item came back",
                  "{count} items came back",
                )}
              </span>
            }
          />
          <Figure
            label={t("Your earnings")}
            value={t.money(shop.payout)}
            hint={
              <span className="text-ink-soft">
                {t("After the {percent}% commission ({amount})", {
                  percent: MERCHANT_FEES.commissionPercent,
                  amount: t.money(shop.commission),
                })}
              </span>
            }
          />
        </dl>

        <Block title={t("Sales per day")}>
          {totals.orders === 0 ? (
            <p className="text-sm text-ink-soft">
              {t("No sales in this period yet. Sales appear here as soon as shoppers order.")}
            </p>
          ) : (
            <SalesChart data={shop.daily} caption={t("Your sales per day")} />
          )}
        </Block>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Block title={t("Best sellers")}>
            {shop.products.length === 0 ? (
              <p className="text-sm text-ink-soft">{t("Nothing sold in this period.")}</p>
            ) : (
              <div
                className="overflow-x-auto"
                role="region"
                aria-label={t("Best sellers")}
                tabIndex={0}
              >
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-line text-ink-subtle">
                      <th scope="col" className="py-2 pe-3 text-start font-normal">
                        {t("Product")}
                      </th>
                      <th scope="col" className="py-2 pe-3 text-end font-normal">
                        {t("Sold")}
                      </th>
                      <th scope="col" className="py-2 text-end font-normal">
                        {t("Net sales")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shop.products.map((p) => (
                      <tr key={p.key} className="border-b border-line last:border-0">
                        <th scope="row" className="py-2 pe-3 text-start font-normal">
                          {label.product(p.key, p.label)}
                        </th>
                        <td className="py-2 pe-3 text-end tabular-nums">{t.number(p.units)}</td>
                        <td className="py-2 text-end tabular-nums">{t.money(p.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Block>
          <Block
            title={t("Shoppers waiting for a restock")}
            description={t("Sold-out sizes shoppers asked to hear about. Restock these first.")}
          >
            {restock.length === 0 ? (
              <p className="text-sm text-ink-soft">{t("Nobody is waiting for a restock.")}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line text-sm">
                {restock.map((r) => (
                  <li key={r.productId} className="flex flex-col gap-1 py-2">
                    <span className="font-medium">{label.product(r.productId, r.name)}</span>
                    <span className="text-ink-soft">
                      {r.sizes
                        .map((s) =>
                          t("{size}: {count} waiting", {
                            size: s.size,
                            count: t.number(s.waiting),
                          }),
                        )
                        .join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Block>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Block title={t("Sizes")}>
            <ShareBars
              rows={shop.sizes.map((r) => ({ key: r.key, label: r.label, share: r.share }))}
              empty={t("Nothing sold in this period.")}
            />
          </Block>
          <Block title={t("Colours")}>
            <ShareBars
              rows={shop.colors.map((r) => ({
                key: r.key,
                label: label.color(r.label),
                share: r.share,
              }))}
              empty={t("Nothing sold in this period.")}
            />
          </Block>
          <Block title={t("Where it ships")}>
            <ShareBars
              rows={shop.regions.map((r) => ({
                key: r.key,
                label: label.region(r.key),
                share: r.share,
              }))}
              empty={t("Nothing sold in this period.")}
            />
          </Block>
          <Block title={t("Why items came back")}>
            {shop.returnReasons.length === 0 ? (
              <p className="text-sm text-ink-soft">{t("No returns in this period.")}</p>
            ) : (
              <ShareBars
                rows={shop.returnReasons.map((r) => ({
                  key: r.reason,
                  label: label.reason(r.reason),
                  share: totals.returnedUnits > 0 ? r.units / totals.returnedUnits : 0,
                  value: t.number(r.units),
                }))}
                empty=""
              />
            )}
          </Block>
        </div>
      </section>

      <section aria-labelledby="market" className="flex flex-col gap-4 border-t border-line pt-8">
        <div>
          <h2 id="market" className="font-display text-2xl">
            {t("The market")}
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-ink-soft">
            {t(
              "Every shop on Texora in the last {days} days, anonymised: a figure shows only where at least {shops} shops sell, and never another shop's name or sales. Updated every hour.",
              { days, shops: MARKET_MIN_SHOPS },
            )}
          </p>
        </div>

        {!market.enough ? (
          <p className="border border-line bg-surface p-6 text-sm">
            {t(
              "Not enough shops have sold in this period to show the market without revealing anyone's sales. Try a longer period.",
            )}
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Figure label={t("Orders across Texora")} value={t.number(market.orders)} />
              <Figure label={t("Average order")} value={t.money(market.averageOrder)} />
              <Figure label={t("Shops with sales")} value={t.number(market.shops)} />
            </dl>

            {yours.length > 0 && (
              <Block
                title={t("Your categories")}
                description={t(
                  "How each category you sell in is doing, and where your prices sit against the market's typical price.",
                )}
              >
                <CategoryTable
                  rows={yours}
                  t={t}
                  name={label.category}
                  own={(key) => ownCategories.get(key)}
                  ownMedian={(key) => shop.medianPrices[key]}
                />
              </Block>
            )}

            <Block
              title={t("Top categories")}
              description={t("What shoppers buy most across Texora, and how fast it's growing.")}
            >
              {market.categories.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  {t(
                    "No category has enough shops selling yet to show it without revealing anyone's sales.",
                  )}
                </p>
              ) : (
                <CategoryTable rows={market.categories.slice(0, 10)} t={t} name={label.category} />
              )}
            </Block>

            {focus && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Block
                  title={t("Prices that sell in {category}", {
                    category: label.category(focus.key),
                  })}
                  description={t("Share of items sold in each price range.")}
                >
                  <ShareBars
                    rows={focus.bands.map((share, i) => ({
                      key: String(i),
                      label: bandLabel(i),
                      share,
                    }))}
                    empty=""
                  />
                </Block>
                <Block
                  title={t("Sizes that sell in {category}", {
                    category: label.category(focus.key),
                  })}
                >
                  <ShareBars
                    rows={focus.sizes.map((r) => ({
                      key: r.label,
                      label: r.label,
                      share: r.share,
                    }))}
                    empty=""
                  />
                </Block>
                <Block
                  title={t("Colours that sell in {category}", {
                    category: label.category(focus.key),
                  })}
                >
                  <ShareBars
                    rows={focus.colors.map((r) => ({
                      key: r.label,
                      label: label.color(r.label),
                      share: r.share,
                    }))}
                    empty=""
                  />
                </Block>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Block title={t("Where shoppers are")}>
                <ShareBars
                  rows={market.regions.map((r) => ({
                    key: r.key,
                    label: label.region(r.key),
                    share: r.share,
                  }))}
                  empty=""
                />
              </Block>
              <Block title={t("Sizes in demand")}>
                <ShareBars
                  rows={market.sizes.map((r) => ({ key: r.label, label: r.label, share: r.share }))}
                  empty=""
                />
              </Block>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function CategoryTable({
  rows,
  t,
  name,
  own,
  ownMedian,
}: {
  rows: readonly MarketCategory[];
  t: Awaited<ReturnType<typeof getT>>;
  name: (key: string) => string;
  own?: (key: string) => { units: number } | undefined;
  ownMedian?: (key: string) => number | undefined;
}) {
  const growth = (g: number | null) =>
    g === null ? t("New") : `${g > 0 ? "+" : ""}${t.number(Math.round(g * 100))}%`;
  return (
    <div className="overflow-x-auto" role="region" aria-label={t("Categories")} tabIndex={0}>
      <table className="w-full min-w-[36rem] text-start text-sm">
        <thead>
          <tr className="border-b border-line text-ink-subtle">
            <th scope="col" className="py-2 pe-3 text-start font-normal">
              {t("Category")}
            </th>
            <th scope="col" className="py-2 pe-3 text-end font-normal">
              {t("Share of sales")}
            </th>
            <th scope="col" className="py-2 pe-3 text-end font-normal">
              {t("Growth")}
            </th>
            <th scope="col" className="py-2 pe-3 text-end font-normal">
              {t("Typical price")}
            </th>
            {ownMedian && (
              <th scope="col" className="py-2 pe-3 text-end font-normal">
                {t("Your typical price")}
              </th>
            )}
            {own && (
              <th scope="col" className="py-2 pe-3 text-end font-normal">
                {t("Your share")}
              </th>
            )}
            <th scope="col" className="py-2 text-end font-normal">
              {t("Returned")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => {
            const mine = own?.(c.key);
            const myPrice = ownMedian?.(c.key);
            return (
              <tr key={c.key} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pe-3 text-start font-normal">
                  {name(c.key)}
                </th>
                <td className="py-2 pe-3 text-end tabular-nums">{pct(c.share)}</td>
                <td className="py-2 pe-3 text-end tabular-nums">{growth(c.growth)}</td>
                <td className="py-2 pe-3 text-end tabular-nums">{t.money(c.medianPrice)}</td>
                {ownMedian && (
                  <td className="py-2 pe-3 text-end tabular-nums">
                    {myPrice ? t.money(myPrice) : "—"}
                  </td>
                )}
                {own && (
                  <td className="py-2 pe-3 text-end tabular-nums">
                    {mine && c.units > 0 ? pct(mine.units / c.units) : "—"}
                  </td>
                )}
                <td className="py-2 text-end tabular-nums">{pct(c.returnRate)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
