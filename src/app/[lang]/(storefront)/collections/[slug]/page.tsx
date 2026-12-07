import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import {
  ListingPageSkeleton,
  ListingSkeleton,
  ProductListing,
} from "@/components/plp/ProductListing";
import { getCollection } from "@/lib/catalog/queries";
import { getT, languageAlternates, getLocale } from "@/i18n/server";

/** Prerenders the seeded collections. */
export function generateStaticParams() {
  return [{ slug: "the-linen-edit" }, { slug: "new-arrivals" }, { slug: "knitwear" }];
}

/** Title, description and canonical URL for a collection. */
export async function generateMetadata({
  params,
}: PageProps<"/[lang]/collections/[slug]">): Promise<Metadata> {
  const collection = await getCollection((await params).slug, await getLocale());
  if (!collection) return {};
  return {
    title: collection.seo.title ?? collection.name,
    description: collection.seo.description ?? collection.description,
    alternates: await languageAlternates(`/collections/${collection.slug}`),
  };
}

async function CollectionContent({
  params,
  searchParams,
}: PageProps<"/[lang]/collections/[slug]">) {
  const t = await getT();
  const collection = await getCollection((await params).slug, await getLocale());
  if (!collection) notFound();
  const basePath = `/collections/${collection.slug}`;

  return (
    <>
      <header className="bg-surface-muted">
        <div className="container-page section-y text-center">
          <p className="text-label text-ink-subtle">{t("Collection")}</p>
          <h1 className="mt-4 font-display text-5xl">{collection.name}</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-ink-soft">{t(collection.description)}</p>
        </div>
      </header>
      <div className="container-page pt-8 pb-24">
        <Breadcrumbs
          items={[
            { label: t("Home"), href: "/" },
            { label: collection.name, href: basePath },
          ]}
          className="mb-8"
        />
        <Suspense fallback={<ListingSkeleton />}>
          <ProductListing
            scope={{ collection: collection.slug }}
            searchParams={searchParams}
            basePath={basePath}
          />
        </Suspense>
      </div>
    </>
  );
}

/**
 * Unknown URLs must answer with a real 404 status, which is only possible
 * before streaming starts, so the route validates its params up front.
 * Every known URL is prerendered; the listing still streams behind Suspense.
 */
export const instant = false;

/** Collection listing with filters, sort and pagination. */
export default async function Page(props: PageProps<"/[lang]/collections/[slug]">) {
  if (!(await getCollection((await props.params).slug))) notFound();
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <CollectionContent {...props} />
    </Suspense>
  );
}
