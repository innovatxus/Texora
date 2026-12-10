"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { intlLocale } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/client";

/**
 * Sales per day as bars, in the visitor's language and direction. The chart
 * is hidden from assistive technology; the same numbers follow in a visually
 * hidden table.
 */
export function SalesChart({
  data,
  caption,
}: {
  data: ReadonlyArray<{ date: string; revenue: number; orders: number }>;
  caption: string;
}) {
  const t = useT();
  const locale = useLocale();
  const rtl = locale === "ar";
  const day = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(intlLocale(locale), {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  const compact = new Intl.NumberFormat(intlLocale(locale), {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  return (
    <figure>
      <div aria-hidden className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rtl ? [...data].reverse() : [...data]}
            margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis
              dataKey="date"
              tickFormatter={day}
              tick={{ fontSize: 11, fill: "var(--color-ink-subtle)" }}
              interval="preserveStartEnd"
              tickLine={false}
              axisLine={{ stroke: "var(--color-line)" }}
            />
            <YAxis
              orientation={rtl ? "right" : "left"}
              tickFormatter={(v: number) => compact.format(Math.round(v / 100))}
              tick={{ fontSize: 11, fill: "var(--color-ink-subtle)" }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip
              cursor={{ fill: "var(--color-surface-muted)" }}
              formatter={(value) => [t.money(Number(value)), t("Sales")]}
              labelFormatter={(label) => day(String(label))}
            />
            <Bar dataKey="revenue" fill="var(--color-ink)" maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
      <table className="sr-only">
        <thead>
          <tr>
            <th scope="col">{t("Date")}</th>
            <th scope="col">{t("Sales")}</th>
            <th scope="col">{t("Orders")}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <th scope="row">{day(d.date)}</th>
              <td>{t.money(d.revenue)}</td>
              <td>{d.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
