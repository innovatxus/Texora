import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TrackCategory } from "@/components/history/Track";
import { ModuleRenderer } from "@/components/editorial/ModuleRenderer";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import {
  ListingPageSkeleton,
  ListingSkeleton,
  ProductListing,
} from "@/components/plp/ProductListing";
import { GRID_TILES } from "@/config/merchandising";
import { getLivePage } from "@/lib/cms/pages";
import { DEPARTMENT_LABELS } from "@/config/departments";
import { DEPARTMENTS, type Department } from "@/lib/validation";
import { getT, languageAlternates, getLocale } from "@/i18n/server";

/** The heading over each department's full listing. */
const SHOP_ALL: Record<Department, string> = {
  women: "Shop all women",
  men: "Shop all men",
  cosmetics: "Shop all cosmetics",
};

function asDepartment(value: string): Department | null {
  return (DEPARTMENTS as readonly string[]).includes(value) ? (value as Department) : null;
}

/** Prerenders every department landing page. */
export function generateStaticParams() {
  return DEPARTMENTS.map((department) => ({ department }));
}

/** Title, description and canonical URL for a department landing page. */
export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[department]">): Promise<Metadata> {
  const department = asDepartment((await params).department);
  if (!department) return {};
  const page = await getLivePage(department, await getLocale());
  return {
    title: page?.seo.title ?? (await getT())(DEPARTMENT_LABELS[department]),
    description: page?.seo.description,
    // Filtered views canonicalise to the unfiltered department.
    alternates: await languageAlternates(`/${department}`),
  };
}

async function DepartmentContent({ params, searchParams }: PageProps<"/[lang]/[department]">) {
  const t = await getT();
  const department = asDepartment((await params).department);
  if (!department) notFound();
  const page = await getLivePage(department, await getLocale());
  const label = t(DEPARTMENT_LABELS[department]);

  return (
    <>
      <TrackCategory id={department} label={label} />
      {page && <ModuleRenderer modules={page.modules} />}
      <section
        id="shop"
        aria-labelledby="shop-all"
        className="container-page scroll-mt-24 section-y"
      >
        <Breadcrumbs
          items={[
            { label: t("Home"), href: "/" },
            { label, href: `/${department}` },
          ]}
        />
        <h2 id="shop-all" className="mt-4 mb-8 font-display text-4xl">
          {t(SHOP_ALL[department])}
        </h2>
        <Suspense fallback={<ListingSkeleton />}>
          <ProductListing
            scope={{ department }}
            searchParams={searchParams}
            basePath={`/${department}`}
            tiles={GRID_TILES[department] ?? []}
          />
        </Suspense>
      </section>
    </>
  );
}

/**
 * Unknown URLs must answer with a real 404 status, which is only possible
 * before streaming starts, so the route validates its params up front.
 * Every known URL is prerendered; the listing still streams behind Suspense.
 */
export const instant = false;

/** Department landing page: CMS modules followed by the full department listing. */
export default async function Page(props: PageProps<"/[lang]/[department]">) {
  if (!asDepartment((await props.params).department)) notFound();
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <DepartmentContent {...props} />
    </Suspense>
  );
}
