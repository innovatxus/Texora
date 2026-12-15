import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ContactForm } from "@/components/merchant/onboarding/ContactForm";
import { getMerchantContext } from "@/lib/merchant/context";
import { listLocations, shipFromLocations } from "@/lib/merchant/repositories/locations";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Contact & policies") };
}

/** Step 3: public email and phone, returns and shipping (website and social are in Settings). */
export default async function Page() {
  const t = await getT();
  const { shop } = await getMerchantContext();
  if (!shop) redirect("/merchant/onboarding/basics");
  const shipFrom = shipFromLocations(await listLocations(shop.id));
  return (
    <section aria-labelledby="step-title" className="flex flex-col gap-6">
      <div>
        <h2 id="step-title" className="font-display text-3xl">
          {t("Contact & policies")}
        </h2>
        <p className="mt-2 text-ink-soft">
          {t("How shoppers reach you, and what to expect after they buy.")}
        </p>
      </div>
      <ContactForm
        mode="onboarding"
        shop={shop}
        shipFromOptions={shipFrom.map((l) => ({ value: l.id, label: l.name }))}
      />
    </section>
  );
}
