import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackCategory } from "@/components/history/Track";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import {
  ListingPageSkeleton,
  ListingSkeleton,
  ProductListing,
} from "@/components/plp/ProductListing";
import { Link } from "@/components/primitives";
import { getT, languageAlternates } from "@/i18n/server";

/** Quick links into each department's own accessory categories. */
const LINKS = [
  { label: "Women's bags", href: "/women/bags" },
  { label: "Women's jewellery & watches", href: "/women/jewellery-watches" },
  { label: "Men's bags", href: "/men/bags" },
  { label: "Men's watches & jewellery", href: "/men/watches-jewellery" },
] as const;

/** Title, description and canonical URL for the Accessories section. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Accessories"),
    description: t("Bags, belts, scarves, sunglasses, jewellery and watches for women and men."),
    alternates: await languageAlternates("/accessories"),
  };
}

async function AccessoriesContent({ searchParams }: PageProps<"/[lang]/accessories">) {
  const t = await getT();
  return (
    <div className="container-page pt-8 pb-24">
      <TrackCategory id="accessories" label={t("Accessories")} />
      <Breadcrumbs
        items={[
          { label: t("Home"), href: "/" },
          { label: t("Accessories"), href: "/accessories" },
        ]}
      />
      <h1 className="mt-4 font-display text-5xl">{t("Accessories")}</h1>
      <p className="mt-3 max-w-prose text-ink-soft">
        {t("Bags, belts, scarves, sunglasses, jewellery and watches for women and men.")}
      </p>
      <ul className="mt-5 mb-8 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href}>{t(l.label)}</Link>
          </li>
        ))}
      </ul>
      <Suspense fallback={<ListingSkeleton />}>
        <ProductListing
          scope={{ section: "accessories" }}
          searchParams={searchParams}
          basePath="/accessories"
        />
      </Suspense>
    </div>
  );
}

/** Accessories: the women's and men's bags, accessories, jewellery and watches on one page. */
export default function Page(props: PageProps<"/[lang]/accessories">) {
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <AccessoriesContent {...props} />
    </Suspense>
  );
}
