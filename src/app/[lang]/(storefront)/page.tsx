import type { Metadata } from "next";
import { getLocale, getT, languageAlternates } from "@/i18n/server";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ModuleRenderer } from "@/components/editorial/ModuleRenderer";
import { ContinueBrowsing } from "@/components/history/ContinueBrowsing";
import { ButtonLink } from "@/components/primitives";
import { brand } from "@/config/brand";
import { PUBLIC_SOCIAL_LINKS } from "@/config/navigation";
import { getLivePage } from "@/lib/cms/pages";
import { siteStructuredData } from "@/lib/seo/site-structured-data";
import { siteUrl } from "@/lib/site-url";

/** Who runs the site, for search engines (site name, logo, social profiles). */
function SiteJsonLd() {
  const data = siteStructuredData({
    origin: siteUrl("/"),
    name: brand.name,
    logoPath: "/icons/icon-512.png",
    email: brand.support.email,
    phone: brand.support.phone,
    profiles: PUBLIC_SOCIAL_LINKS.map((l) => l.profile ?? l.href),
  });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/** Title and description for the home page, from its CMS record. */
export async function generateMetadata(): Promise<Metadata> {
  const page = await getLivePage("home", await getLocale());
  return {
    title: { absolute: page?.seo.title ?? brand.name },
    description: page?.seo.description ?? brand.description,
    alternates: await languageAlternates("/"),
  };
}

/** Home page assembled from CMS modules. */
export default async function HomePage() {
  const t = await getT();
  const page = await getLivePage("home", await getLocale());
  if (!page || page.modules.length === 0) {
    return (
      <>
        <SiteJsonLd />
        <ErrorState
          layout="page"
          title={brand.name}
          description={brand.tagline}
          actions={
            <>
              <ButtonLink href="/women">{t("Shop women")}</ButtonLink>
              <ButtonLink href="/men" variant="secondary">
                {t("Shop men")}
              </ButtonLink>
            </>
          }
        />
      </>
    );
  }
  // Personalised, so it renders in the browser: placed before the first
  // product row, below the fold, where appearing can't move what's on screen.
  const firstRow = page.modules.findIndex((m) => m.type === "productCarousel");
  return (
    <>
      <SiteJsonLd />
      <ModuleRenderer
        modules={page.modules}
        slot={{
          index: firstRow === -1 ? page.modules.length : firstRow,
          content: <ContinueBrowsing />,
        }}
      />
    </>
  );
}
