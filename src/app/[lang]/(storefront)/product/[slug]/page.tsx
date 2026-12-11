import { CURRENCY } from "@/config/locale";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductCard } from "@/components/commerce/ProductCard";
import { ProductRail } from "@/components/editorial/ProductCarousel";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { DetailsAccordion } from "@/components/pdp/DetailsAccordion";
import {
  ProductDetail,
  ProductDetailFromParams,
  type PdpProductView,
} from "@/components/pdp/ProductDetail";
import { RecentlyViewed } from "@/components/pdp/RecentlyViewed";
import { Reviews } from "@/components/pdp/Reviews";
import { brand } from "@/config/brand";
import { sizeGuideFor } from "@/config/size-guides";
import { departmentLabel as departmentLabelOf } from "@/config/departments";
import { sortProducts } from "@/lib/catalog/listing";
import { getPdpData, listLiveProductSlugs, type PdpData } from "@/lib/catalog/pdp";
import { getListingIndex, getProductsForIds } from "@/lib/catalog/queries";
import { clientEnv } from "@/lib/env/client";
import { getDeliveryTerms } from "@/lib/delivery/terms";
import { getPublicShopById } from "@/lib/merchant/storefront";
import { getT, languageAlternates, getLocale } from "@/i18n/server";
import { smoothProse } from "@/lib/format/prose";

/** Prerenders every live product page. */
export async function generateStaticParams() {
  const slugs = await listLiveProductSlugs();
  // Cache Components needs at least one entry. A new store has no products yet;
  // "texora" is a reserved name, never a product, so it renders the not-found page.
  return (slugs.length ? slugs : ["texora"]).map((slug) => ({ slug }));
}

/** Title, description, canonical URL and share image for a product. */
export async function generateMetadata({
  params,
}: PageProps<"/[lang]/product/[slug]">): Promise<Metadata> {
  const data = await getPdpData((await params).slug, await getLocale());
  if (!data) return {};
  const { product } = data;
  const image = product.colors[0]?.images[0];
  return {
    title: product.seo.title ?? product.name,
    description: product.seo.description ?? product.description.slice(0, 155),
    alternates: await languageAlternates(`/product/${product.slug}`),
    openGraph: {
      type: "website",
      title: product.name,
      ...(image ? { images: [{ url: image.url, alt: image.alt }] } : {}),
    },
  };
}

function productJsonLd(data: PdpData) {
  const { product, variants, summary } = data;
  const url = new URL(`/product/${product.slug}`, clientEnv.NEXT_PUBLIC_SITE_URL).toString();
  const inStock = variants.some((v) => v.online > 0);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.styleId,
    brand: { "@type": "Brand", name: brand.name },
    image: product.colors.flatMap((c) =>
      c.images.slice(0, 1).map((i) => new URL(i.url, clientEnv.NEXT_PUBLIC_SITE_URL).toString()),
    ),
    url,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: CURRENCY,
      lowPrice: (product.priceRange.min / 100).toFixed(2),
      highPrice: (product.priceRange.max / 100).toFixed(2),
      offerCount: variants.length,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
    },
    ...(summary.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: summary.average,
            reviewCount: summary.count,
          },
        }
      : {}),
  };
}

async function CompleteTheLook({ ids }: { ids: string[] }) {
  const t = await getT();
  const products = await getProductsForIds(ids, t.locale);
  if (products.length === 0) return null;
  return (
    <section className="container-page section-y">
      <h2 className="font-display text-3xl">{t("Complete the look")}</h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
        {products.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} sizes="(min-width: 768px) 33vw, 50vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function YouMayAlsoLike({
  productId,
  categoryKey,
}: {
  productId: string;
  categoryKey: string;
}) {
  const t = await getT();
  const index = await getListingIndex(t.locale);
  const similar = sortProducts(
    index.filter((p) => p.id !== productId && p.categoryPath.join("/") === categoryKey),
    "best_sellers",
  ).slice(0, 8);
  if (similar.length === 0) return null;
  return <ProductRail heading={t("You may also like")} products={similar} />;
}

/**
 * Unknown slugs must answer 404 before streaming starts; every live product
 * is prerendered, and ?color= is read on the client behind Suspense.
 */
export const instant = false;

/** Product detail page (PDP): gallery, buy box, details, recommendations and reviews. */
export default async function ProductPage({ params }: PageProps<"/[lang]/product/[slug]">) {
  const t = await getT();
  const data = await getPdpData((await params).slug, await getLocale());
  if (!data) notFound();
  const { product, variants, reviews, summary, categoryName } = data;
  // Merchant products: only the processing time is used. The shop's name and
  // details are never shown to shoppers (merchants and staff see them).
  const [merchant, delivery] = await Promise.all([
    product.shopId ? getPublicShopById(product.shopId) : null,
    getDeliveryTerms(),
  ]);
  const departmentLabel = departmentLabelOf(product.department);
  const beauty = product.department === "cosmetics";
  const categoryHref = `/${product.categoryPath.join("/")}`;
  const defaultColor = product.colors[0]?.code ?? "";

  const view: PdpProductView = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    fitFamilies: product.fitFamilies,
    sizeType: product.sizeType,
    colors: product.colors.map((c) => ({
      code: c.code,
      name: c.name,
      swatch: c.swatch,
      images: c.images.map((i) => ({ url: i.url, alt: i.alt })),
    })),
    priceRange: product.priceRange,
    badges: product.badges,
    ratingAvg: summary.average,
    ratingCount: summary.count,
    fitScore: summary.fit,
    finalSale: product.badges.includes("final_sale"),
  };

  const shared = {
    product: view,
    variants,
    sizeGuide: sizeGuideFor(product.department, product.sizeType),
    delivery,
    breadcrumbs: (
      <Breadcrumbs
        items={[
          { label: t("Home"), href: "/" },
          { label: departmentLabel, href: `/${product.department}` },
          { label: categoryName, href: categoryHref },
          { label: product.name, href: `/product/${product.slug}` },
        ]}
      />
    ),
    details: (
      <>
        <DetailsAccordion
          sections={[
            {
              id: "description",
              title: t("Description"),
              // Smooth paragraphs, also for products saved with bullet points.
              content: (
                <div className="flex max-w-prose flex-col gap-3">
                  {smoothProse(product.description)
                    .split("\n\n")
                    .map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                </div>
              ),
            },
            ...(beauty
              ? []
              : [
                  {
                    id: "fit",
                    title: t("Fit & sizing"),
                    content: (
                      <ul className="flex flex-col gap-2">
                        {product.details.fitNotes && <li>{product.details.fitNotes}</li>}
                        {product.details.modelInfo && <li>{product.details.modelInfo}</li>}
                        <li>
                          {t("Available in {fits}.", {
                            fits: product.fitFamilies
                              .map((f) => t(f.charAt(0).toUpperCase() + f.slice(1)))
                              .join(t(", ")),
                          })}
                        </li>
                      </ul>
                    ),
                  },
                ]),
            {
              id: "fabric",
              title: beauty ? t("How to use & ingredients") : t("Fabric & care"),
              content: (
                <ul className="flex list-disc flex-col gap-1 ps-5">
                  {product.details.fabricCare.map((line) => (
                    <li key={line}>{t(line)}</li>
                  ))}
                </ul>
              ),
            },
            {
              id: "shipping",
              title: t("Shipping & returns"),
              content: (
                <p className="max-w-prose">
                  {delivery
                    ? `${t("Free standard delivery on orders over {amount}.", { amount: t.money(delivery.freeFrom) })} `
                    : ""}
                  {merchant
                    ? `${t("Ships within {days} business days.", { days: merchant.shop.shipping.processingTime.replace("-", "–") })} `
                    : ""}
                  {t("Free returns within 15 days by courier collection.")}
                  {product.badges.includes("final_sale") &&
                    ` ${t("This item is final sale and can't be returned or exchanged.")}`}
                </p>
              ),
            },
          ]}
        />
      </>
    ),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd(data)).replace(/</g, "\\u003c"),
        }}
      />
      <div className="container-page pt-6 pb-16 lg:pt-10">
        <Suspense fallback={<ProductDetail {...shared} initialColor={defaultColor} />}>
          <ProductDetailFromParams {...shared} defaultColor={defaultColor} />
        </Suspense>
      </div>
      <CompleteTheLook ids={product.completeTheLook} />
      <YouMayAlsoLike productId={product.id} categoryKey={product.categoryPath.join("/")} />
      <Reviews
        productId={product.id}
        productName={product.name}
        reviews={reviews}
        summary={summary}
        fitFamilies={product.fitFamilies}
      />
      <RecentlyViewed excludeId={product.id} />
    </>
  );
}
