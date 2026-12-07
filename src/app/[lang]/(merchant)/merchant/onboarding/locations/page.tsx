import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LocationsManager } from "@/components/merchant/locations/LocationsManager";
import { getMerchantContext } from "@/lib/merchant/context";
import { listLocations } from "@/lib/merchant/repositories/locations";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Locations") };
}

/** Step 4: where orders ship from, and any stores shoppers can visit. */
export default async function Page() {
  const t = await getT();
  const { shop } = await getMerchantContext();
  if (!shop) redirect("/merchant/onboarding/basics");
  const locations = await listLocations(shop.id);
  return (
    <section aria-labelledby="step-title" className="flex flex-col gap-6">
      <div>
        <h2 id="step-title" className="font-display text-3xl">
          {t("Locations")}
        </h2>
        <p className="mt-2 text-ink-soft">
          {t("Add where your orders ship from. You can add more locations later.")}
        </p>
      </div>
      <LocationsManager mode="onboarding" shopId={shop.id} locations={locations} />
    </section>
  );
}
