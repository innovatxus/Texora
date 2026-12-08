import { governorateName } from "@/config/locale";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminPageHeader, DetailList, Panel } from "@/components/admin/ui";
import { updateSettingsAction, updateStoreAction } from "@/lib/admin/ops-actions";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission } from "@/lib/auth/rbac";
import { getStoreSettings } from "@/lib/data/admin-records";
import { listStores } from "@/lib/data/catalog-structure";
import { getT } from "@/i18n/server";
import { DATE_TIME } from "@/i18n/translate";

/** Settings title. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Settings") };
}

const dollars = (cents: number) => (cents / 100).toFixed(2);

async function Settings() {
  const t = await getT();
  const session = await requirePagePermission("settings.read");
  const canWrite = hasPermission(session.role, "settings.write");
  const [settings, stores] = await Promise.all([getStoreSettings(), listStores()]);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("Settings")}
        description={t("Store-wide rules. Last changed {value1}.", {
          value1: t.date(settings.updatedAt, DATE_TIME),
        })}
      />
      {canWrite ? (
        <Panel title={t("Delivery, refunds, rewards and features")}>
          <ActionForm
            action={updateSettingsAction}
            submitLabel={t("Save settings")}
            done="Settings saved"
            variant="primary"
            resetOnSuccess={false}
            className="grid gap-4 md:grid-cols-3"
            fields={[
              {
                name: "cairoStandardRate",
                label: t("Standard delivery, Cairo and Giza (EGP)"),
                type: "number",
                step: "0.01",
                required: true,
                defaultValue: dollars(settings.shippingRates.greater_cairo.standard),
              },
              {
                name: "cairoExpressRate",
                label: t("Express delivery, Cairo and Giza (EGP)"),
                type: "number",
                step: "0.01",
                required: true,
                defaultValue: dollars(settings.shippingRates.greater_cairo.express),
              },
              {
                name: "restStandardRate",
                label: t("Standard delivery, Other governorates (EGP)"),
                type: "number",
                step: "0.01",
                required: true,
                defaultValue: dollars(settings.shippingRates.rest_of_egypt.standard),
              },
              {
                name: "restExpressRate",
                label: t("Express delivery, Other governorates (EGP)"),
                type: "number",
                step: "0.01",
                required: true,
                defaultValue: dollars(settings.shippingRates.rest_of_egypt.express),
              },
              {
                name: "freeShippingThreshold",
                label: t("Free standard delivery from (EGP)"),
                type: "number",
                step: "0.01",
                required: true,
                defaultValue: dollars(settings.freeShippingThreshold),
              },
              {
                name: "refundLimit",
                label: t("Customer service refund limit per order (EGP)"),
                type: "number",
                step: "0.01",
                required: true,
                defaultValue: dollars(settings.refundLimits.customer_service),
                hint: t("Admins can refund more."),
              },
              {
                name: "reservationMinutes",
                label: t("Hold stock for card payments (minutes)"),
                type: "number",
                required: true,
                defaultValue: String(settings.reservationMinutes),
              },
              {
                name: "pointsPerDollar",
                label: t("Reward points per EGP 1"),
                type: "number",
                required: true,
                defaultValue: String(settings.loyalty.pointsPerCurrencyUnit),
              },
              {
                name: "enthusiastThreshold",
                label: t("Enthusiast tier from ($ a year)"),
                type: "number",
                step: "0.01",
                required: true,
                defaultValue: dollars(settings.loyalty.tierThresholds.enthusiast),
              },
              {
                name: "iconThreshold",
                label: t("Icon tier from ($ a year)"),
                type: "number",
                step: "0.01",
                required: true,
                defaultValue: dollars(settings.loyalty.tierThresholds.icon),
              },
              {
                name: "birthdayPoints",
                label: t("Birthday reward (points)"),
                type: "number",
                required: true,
                defaultValue: String(settings.loyalty.birthdayRewardPoints),
              },
              {
                name: "cashOnDelivery",
                label: t("Offer pay on delivery"),
                type: "checkbox",
                defaultChecked: settings.features.cashOnDelivery,
              },
              {
                name: "expressPay",
                label: t("Express pay buttons (needs card payments)"),
                type: "checkbox",
                defaultChecked: settings.features.expressPay,
              },
              {
                name: "quickView",
                label: t("Quick view on product cards"),
                type: "checkbox",
                defaultChecked: settings.features.quickView,
              },
              {
                name: "vendorMarketplace",
                label: t("Marketplace merchants"),
                type: "checkbox",
                defaultChecked: settings.features.vendorMarketplace,
              },
            ]}
          />
        </Panel>
      ) : (
        <Panel title={t("Store settings")}>
          <DetailList
            items={[
              [
                "Delivery, Cairo and Giza",
                `${t.money(settings.shippingRates.greater_cairo.standard)} standard · ${t.money(settings.shippingRates.greater_cairo.express)} express`,
              ],
              [
                "Delivery, other governorates",
                `${t.money(settings.shippingRates.rest_of_egypt.standard)} standard · ${t.money(settings.shippingRates.rest_of_egypt.express)} express`,
              ],
              ["Free standard delivery from", t.money(settings.freeShippingThreshold)],
              ["Refund limit (customer service)", t.money(settings.refundLimits.customer_service)],
              ["Points per EGP 1", settings.loyalty.pointsPerCurrencyUnit],
              ["Pay on delivery", settings.features.cashOnDelivery ? "On" : "Off"],
            ]}
          />
        </Panel>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {stores.map((store) => (
          <Panel key={store.id} title={store.name}>
            <p className="mb-3 text-ink-soft">
              {store.address.line1}, {store.address.city}, {governorateName(store.address.region)}
            </p>
            {canWrite ? (
              <ActionForm
                action={updateStoreAction}
                payload={{ storeId: store.id }}
                submitLabel={t("Save store")}
                done="Store saved"
                resetOnSuccess={false}
                fields={[
                  {
                    name: "phone",
                    label: t("Phone"),
                    type: "text",
                    required: true,
                    defaultValue: store.phone,
                  },
                  {
                    name: "status",
                    label: t("Status"),
                    type: "select",
                    required: true,
                    defaultValue: store.status,
                    options: [
                      { value: "open", label: t("Open") },
                      { value: "temporarily_closed", label: t("Temporarily closed") },
                      { value: "closed", label: t("Permanently closed") },
                    ],
                  },
                  {
                    name: "returns",
                    label: t("Accepts returns"),
                    type: "checkbox",
                    defaultChecked: store.services.includes("returns"),
                  },
                  {
                    name: "alterations",
                    label: t("Alterations"),
                    type: "checkbox",
                    defaultChecked: store.services.includes("alterations"),
                  },
                  {
                    name: "styling",
                    label: t("Personal styling"),
                    type: "checkbox",
                    defaultChecked: store.services.includes("styling"),
                  },
                ]}
              />
            ) : (
              <DetailList
                items={[
                  ["Phone", store.phone],
                  ["Status", store.status.replace("_", " ")],
                  ["Services", store.services.join(", ")],
                ]}
              />
            )}
          </Panel>
        ))}
      </div>
    </div>
  );
}

/** Settings: shipping, refunds, reservations, loyalty, feature switches and stores. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Settings />
    </Suspense>
  );
}
