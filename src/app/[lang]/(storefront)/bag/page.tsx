import type { Metadata } from "next";
import { BagPage } from "@/components/bag/BagPage";
import { ProductRail } from "@/components/editorial/ProductCarousel";
import { sortProducts } from "@/lib/catalog/listing";
import { getListingIndex } from "@/lib/catalog/queries";
import { getT } from "@/i18n/server";
import { getLocale } from "@/i18n/server";

/** The bag is personal: never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Your bag"),
    robots: { index: false, follow: false },
  };
}

async function Recommendations() {
  const t = await getT();
  const picks = sortProducts(await getListingIndex(await getLocale()), "best_sellers").slice(0, 8);
  return <ProductRail heading={t("You may also like")} products={picks} />;
}

/** Full bag page with recommendations below. */
export default function Page() {
  return (
    <>
      <BagPage />
      <Recommendations />
    </>
  );
}
