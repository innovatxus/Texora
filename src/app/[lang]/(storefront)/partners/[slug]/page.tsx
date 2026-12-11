import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { buttonVariants } from "@/components/primitives";
import { partnerBySlug, PARTNERS } from "@/config/partners";
import { getT, languageAlternates } from "@/i18n/server";

/** Prerenders every partner page. */
export function generateStaticParams() {
  return PARTNERS.map((p) => ({ slug: p.slug }));
}

/** Title, description and canonical URL for a partner page. */
export async function generateMetadata({
  params,
}: PageProps<"/[lang]/partners/[slug]">): Promise<Metadata> {
  const partner = partnerBySlug((await params).slug);
  if (!partner) return {};
  const t = await getT();
  return {
    title: `${partner.name} · ${t(partner.service)}`,
    description: t(partner.summary),
    alternates: await languageAlternates(`/partners/${partner.slug}`),
  };
}

/** Unknown partners answer with a real 404, so params are checked before streaming. */
export const instant = false;

/** A partner: what they do for merchants and where to get their app. */
export default async function Page({ params }: PageProps<"/[lang]/partners/[slug]">) {
  const partner = partnerBySlug((await params).slug);
  if (!partner) notFound();
  const t = await getT();
  const store = buttonVariants({ variant: "secondary" });

  return (
    <div className="container-page pt-6 pb-24">
      <Breadcrumbs
        items={[
          { label: t("Home"), href: "/" },
          { label: t("Partners"), href: "/partners" },
          { label: partner.name, href: `/partners/${partner.slug}` },
        ]}
      />
      <div className="mt-8 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-label text-ink-subtle">{t(partner.service)}</p>
          <h1 className="mt-3 font-display text-5xl">{partner.name}</h1>
          <div className="mt-6 flex max-w-prose flex-col gap-4 text-ink-soft">
            {partner.about.map((paragraph) => (
              <p key={paragraph}>{t(paragraph)}</p>
            ))}
          </div>
          <h2 className="mt-10 text-label">{t("What you get")}</h2>
          <ul className="mt-4 flex list-disc flex-col gap-2 ps-5">
            {partner.offers.map((offer) => (
              <li key={offer}>{t(offer)}</li>
            ))}
          </ul>
        </div>
        <aside
          aria-labelledby="get-the-app"
          className="h-fit border border-line bg-surface-muted p-6 lg:col-span-5"
        >
          <h2 id="get-the-app" className="font-display text-3xl">
            {t("Get the {name} app", { name: partner.name })}
          </h2>
          <p className="mt-3 text-ink-soft">
            {t("Download it from your phone's app store to get started.")}
          </p>
          <p className="mt-2 text-sm text-ink-subtle">
            {t("By {publisher}", { publisher: partner.publisher })}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            {partner.apps.appStore && (
              <a
                href={partner.apps.appStore}
                target="_blank"
                rel="noopener noreferrer"
                className={store}
              >
                {t("Download on the App Store")}
              </a>
            )}
            {partner.apps.googlePlay && (
              <a
                href={partner.apps.googlePlay}
                target="_blank"
                rel="noopener noreferrer"
                className={store}
              >
                {t("Get it on Google Play")}
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
