import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandingForm } from "@/components/merchant/onboarding/BrandingForm";
import { getMerchantContext } from "@/lib/merchant/context";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Shop branding") };
}

/** Shop › Branding. */
export default async function Page() {
  const { shop } = await getMerchantContext();
  if (!shop) redirect("/merchant/onboarding/basics");
  return <BrandingForm mode="settings" shopId={shop.id} shopName={shop.name} logo={shop.logo} />;
}
