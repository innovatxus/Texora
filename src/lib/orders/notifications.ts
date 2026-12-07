import { TIME_ZONE } from "@/config/locale";
import "server-only";
import { createElement } from "react";
import { brand } from "@/config/brand";
import { localizePath, type Locale } from "@/i18n/config";
import { emailTranslator } from "@/lib/email/locale";
import { getOrder } from "@/lib/data/orders";
import { sendEmail } from "@/lib/email/send";
import { MerchantNewOrderEmail } from "@/lib/email/templates/MerchantOrder";
import { OrderConfirmationEmail } from "@/lib/email/templates/OrderConfirmation";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { clientEnv } from "@/lib/env/client";
import { orderAccessToken } from "./token";

const dateFormat: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
};

/** Sends (or re-sends) the order confirmation email. */
export async function sendOrderConfirmation(orderId: string): Promise<void> {
  const order = await getOrder(orderId);
  if (!order) throw new Error(`Order ${orderId} not found`);

  const locale: Locale = order.locale ?? "en";
  const t = emailTranslator(locale);
  const address = order.shippingAddress ?? order.billingAddress;
  const delivery = t(
    order.delivery.method === "express"
      ? "Express delivery, arriving {from} – {to}"
      : "Standard delivery, arriving {from} – {to}",
    {
      from: t.date(order.delivery.estimatedFrom, dateFormat),
      to: t.date(order.delivery.estimatedTo, dateFormat),
    },
  );
  const paymentNote = t(
    order.payments.some((p) => p.provider === "cod")
      ? "Pay on delivery"
      : order.payments.some((p) => p.provider === "paymob")
        ? "Card"
        : "Gift card / rewards",
  );

  const url = new URL(
    localizePath(`/order-confirmation/${order.id}`, locale),
    clientEnv.NEXT_PUBLIC_SITE_URL,
  );
  url.searchParams.set("t", orderAccessToken(order.id));

  await sendEmail({
    to: order.email,
    subject: t("Your {brand} order {number}", { brand: brand.name, number: order.number }),
    locale,
    kind: "order_confirmation",
    ref: order.id,
    template: createElement(OrderConfirmationEmail, {
      brandName: brand.name,
      orderNumber: order.number,
      firstName: address.firstName,
      orderUrl: url.toString(),
      lines: order.lines.map((l) => ({
        name: l.name,
        detail: t("{colour} · Size {size}", {
          colour: t(l.colorName),
          size: l.size.replace("x", " × "),
        }),
        quantity: l.quantity,
        lineTotal: l.lineTotal,
      })),
      totals: order.totals,
      delivery,
      paymentNote,
    }),
  });
}

/**
 * Tells each merchant with lines in the order what to ship (only their own
 * items; no payment details). Sent once the order is placed or paid.
 */
export async function notifyMerchantsOfOrder(orderId: string): Promise<void> {
  const order = await getOrder(orderId);
  if (!order || order.vendorIds.length === 0) return;
  const { db } = getFirebaseAdmin();
  for (const vendorId of order.vendorIds) {
    const merchant = await db.collection("merchants").doc(vendorId).get();
    const email = merchant.get("email") as string | undefined;
    // Merchants can turn new-order emails off in settings.
    if (!email || merchant.get("notifications.newOrders") === false) continue;
    const lines = order.lines.filter((l) => l.vendorId === vendorId);
    const items = lines.reduce((n, l) => n + l.quantity, 0);
    const merchantLocale: Locale = merchant.get("locale") === "ar" ? "ar" : "en";
    const mt = emailTranslator(merchantLocale);
    await sendEmail({
      to: email,
      locale: merchantLocale,
      subject: mt.plural(
        items,
        "New order {number}: {count} item to ship",
        "New order {number}: {count} items to ship",
        { number: order.number },
      ),
      kind: "merchant_new_order",
      ref: order.id,
      template: createElement(MerchantNewOrderEmail, {
        brandName: brand.name,
        orderNumber: order.number,
        lines: lines.map((l) => ({
          name: l.name,
          detail: mt("{colour} · Size {size} · Qty {quantity}", {
            colour: mt(l.colorName),
            size: l.size.replace("x", " × "),
            quantity: l.quantity,
          }),
        })),
        link: new URL(
          localizePath(`/merchant/orders/${order.id}`, merchantLocale),
          clientEnv.NEXT_PUBLIC_SITE_URL,
        ).toString(),
      }),
    });
  }
}
