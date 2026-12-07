import type { Metadata } from "next";
import { CheckoutFrame } from "@/components/checkout/CheckoutFrame";
import { ReviewStep } from "@/components/checkout/Steps";
import { getT } from "@/i18n/server";

/** Page title for the review step. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Review your order") };
}

/** Checkout step 5: review everything and place the order. */
export default async function Page() {
  const t = await getT();
  return (
    <CheckoutFrame step="review" title={t("Review your order")}>
      <ReviewStep />
    </CheckoutFrame>
  );
}
