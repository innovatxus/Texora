import type { Metadata } from "next";
import { CheckoutFrame } from "@/components/checkout/CheckoutFrame";
import { ContactStep } from "@/components/checkout/Steps";
import { getT } from "@/i18n/server";

/** Page title for the first checkout step. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Checkout") };
}

/** Checkout step 1: contact email, as a guest or signed in. */
export default async function Page() {
  const t = await getT();
  return (
    <CheckoutFrame step="contact" title={t("Checkout")}>
      <ContactStep />
    </CheckoutFrame>
  );
}
