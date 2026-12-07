import type { Metadata } from "next";
import { CheckoutFrame } from "@/components/checkout/CheckoutFrame";
import { ShippingStep } from "@/components/checkout/Steps";
import { getT } from "@/i18n/server";

/** Page title for the shipping step. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Shipping address") };
}

/** Checkout step 2: shipping address. */
export default async function Page() {
  const t = await getT();
  return (
    <CheckoutFrame step="shipping" title={t("Shipping address")}>
      <ShippingStep />
    </CheckoutFrame>
  );
}
