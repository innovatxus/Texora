import type { Metadata } from "next";
import { CheckoutFrame } from "@/components/checkout/CheckoutFrame";
import { PaymentStep } from "@/components/checkout/Steps";
import { getT } from "@/i18n/server";

/** Page title for the payment step. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Payment") };
}

/** Checkout step 4: payment method, gift card, rewards and billing address. */
export default async function Page() {
  const t = await getT();
  return (
    <CheckoutFrame step="payment" title={t("Payment")}>
      <PaymentStep />
    </CheckoutFrame>
  );
}
