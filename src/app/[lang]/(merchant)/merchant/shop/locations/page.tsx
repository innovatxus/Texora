import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LocationsManager } from "@/components/merchant/locations/LocationsManager";
import { getMerchantContext } from "@/lib/merchant/context";
import { listLocations } from "@/lib/merchant/repositories/locations";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Shop locations") };
}

/** Shop › Locations. */
export default async function Page() {
  const { shop } = await getMerchantContext();
  if (!shop) redirect("/merchant/onboarding/basics");
  return (
    <LocationsManager mode="settings" shopId={shop.id} locations={await listLocations(shop.id)} />
  );
}
