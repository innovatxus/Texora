import type { Metadata } from "next";
import { ShopLinksForm } from "@/components/merchant/settings/ShopLinksForm";
import { getMerchantContext } from "@/lib/merchant/context";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Website & social") };
}

/** Settings › Website & social. Before there's a shop, it points to creating one. */
export default async function Page() {
  const t = await getT();
  const { shop } = await getMerchantContext();
  return (
    <section aria-labelledby="links-heading" className="flex flex-col gap-4">
      <h2 id="links-heading" className="text-label">
        {t("Website & social")}
      </h2>
      {shop ? (
        <ShopLinksForm shop={shop} />
      ) : (
        <p className="text-ink-soft">
          {t("Set up your shop first, then add its website and social accounts here.")}
        </p>
      )}
    </section>
  );
}
