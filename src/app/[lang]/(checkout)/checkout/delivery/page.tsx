import type { Metadata } from "next";
import { CheckoutFrame } from "@/components/checkout/CheckoutFrame";
import { DeliveryStep } from "@/components/checkout/Steps";
import { getT } from "@/i18n/server";

/** Page title for the delivery step. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Delivery") };
}

/** Checkout step 3: choose standard or express delivery. */
export default async function Page() {
  const t = await getT();
  return (
    <CheckoutFrame step="delivery" title={t("Delivery")}>
      <DeliveryStep />
    </CheckoutFrame>
  );
}
