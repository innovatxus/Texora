import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { partnerBySlug, PARTNERS, type Partner } from "@/config/partners";
import { getLocale, getT, languageAlternates } from "@/i18n/server";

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

const BADGES = "/media/partners/badges";

/**
 * The stores' own badges (Apple's and Google's artwork, in the page's
 * language), all 40px tall as both guidelines ask, wrapping when narrow.
 */
async function StoreButtons({ partner }: { partner: Partner }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const lang = locale === "ar" ? "ar" : "en";
  const { appStore, googlePlay } = partner.apps;
  const stores = [
    ...(appStore
      ? [
          {
            href: appStore,
            label: t("Download on the App Store"),
            src: `${BADGES}/app-store-${lang}.svg`,
            width: 120,
          },
        ]
      : []),
    ...(googlePlay
      ? [
          {
            href: googlePlay,
            label: t("Get it on Google Play"),
            src: `${BADGES}/google-play-${lang}.png`,
            width: 134,
          },
        ]
      : []),
  ];
  return (
    <div className="flex flex-wrap items-center gap-3">
      {stores.map((s) => (
        <a
          key={s.href}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg inline-flex shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Image
            src={s.src}
            alt={s.label}
            width={s.width}
            height={40}
            unoptimized
            className="h-10 w-auto"
          />
        </a>
      ))}
    </div>
  );
}

/**
 * The app as it looks in the store (icon, name, publisher) beside the
 * download buttons, so shoppers and merchants recognise the right app there.
 */
async function StoreCard({ partner }: { partner: Partner }) {
  const t = await getT();
  return (
    <div className="flex flex-col gap-4 border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <Image
          src={partner.icon.src}
          alt={t(partner.icon.alt)}
          width={64}
          height={64}
          unoptimized
          className="rounded-2xl shadow-sm size-16 shrink-0"
        />
        <div className="min-w-0">
          <p className="font-medium">{partner.name}</p>
          <p className="text-sm text-ink-soft">{partner.publisher}</p>
          <p className="mt-1 text-xs text-ink-subtle">{t("Look for this icon in the store")}</p>
        </div>
      </div>
      <StoreButtons partner={partner} />
    </div>
  );
}

/** Unknown partners show the not-found page (D-039), so params are checked before streaming. */
export const instant = false;

/**
 * A partner: what the app does, screenshots, every tool, who it's for and
 * where to get it. Images are small files served as they are.
 */
export default async function Page({ params }: PageProps<"/[lang]/partners/[slug]">) {
  const partner = partnerBySlug((await params).slug);
  if (!partner) notFound();
  const t = await getT();
  const [lead, ...about] = partner.about;

  return (
    <div className="container-page pt-6 pb-24">
      <Breadcrumbs
        items={[
          { label: t("Home"), href: "/" },
          { label: t("Partners"), href: "/partners" },
          { label: partner.name, href: `/partners/${partner.slug}` },
        ]}
      />

      <header className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center">
        <Image
          src={partner.icon.src}
          alt={t(partner.icon.alt)}
          width={112}
          height={112}
          unoptimized
          priority
          className="rounded-3xl size-24 shrink-0 sm:size-28"
        />
        <div className="min-w-0">
          <p className="text-label text-ink-subtle">{t(partner.service)}</p>
          <h1 className="mt-2 font-display text-5xl">{partner.name}</h1>
          <p className="mt-2 text-ink-soft">
            {t("By {publisher}", { publisher: partner.publisher })}
          </p>
        </div>
      </header>
      <p className="mt-6 max-w-prose font-display text-2xl">{t(lead ?? partner.summary)}</p>
      <div className="mt-6 max-w-2xl">
        <StoreCard partner={partner} />
      </div>

      <section aria-labelledby="screens" className="mt-12">
        <h2 id="screens" className="sr-only">
          {t("Screenshots")}
        </h2>
        <ul className="-mx-4 flex snap-x snap-mandatory scrollbar-thin gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
          {partner.screenshots.map((shot) => (
            <li key={shot.src} className="w-56 shrink-0 snap-start md:w-auto">
              <Image
                src={shot.src}
                alt={t(shot.alt)}
                width={shot.width}
                height={shot.height}
                unoptimized
                sizes="(min-width: 768px) 25vw, 14rem"
                className="rounded-2xl h-auto w-full border border-line"
              />
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-14 grid gap-12 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-12 lg:col-span-7 xl:col-span-8">
          <section aria-labelledby="about">
            <h2 id="about" className="font-display text-3xl">
              {t("About {name}", { name: partner.name })}
            </h2>
            <div className="mt-4 flex max-w-prose flex-col gap-4 text-ink-soft">
              {about.map((paragraph) => (
                <p key={paragraph}>{t(paragraph)}</p>
              ))}
            </div>
          </section>

          <section aria-labelledby="tools">
            <h2 id="tools" className="font-display text-3xl">
              {t("All {count} tools", { count: partner.tools.length })}
            </h2>
            <ul className="mt-6 grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2">
              {partner.tools.map((tool) => (
                <li key={tool.name} className="bg-surface p-4 sm:odd:last:col-span-2">
                  <p className="font-medium">{tool.name}</p>
                  <p className="mt-1 text-sm text-ink-soft">{t(tool.text)}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="for-you">
            <h2 id="for-you" className="font-display text-3xl">
              {t("Built for your category")}
            </h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {partner.categories.map((c) => (
                <li key={c} className="border border-line bg-surface px-3 py-1.5 text-sm">
                  {t(c)}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="flex h-fit flex-col gap-6 lg:col-span-5 xl:col-span-4">
          <section aria-labelledby="privacy" className="border border-line bg-surface-muted p-6">
            <h2 id="privacy" className="font-display text-2xl">
              {t(partner.privacy.title)}
            </h2>
            <p className="mt-3 text-ink-soft">{t(partner.privacy.text)}</p>
          </section>
          <section aria-labelledby="get-the-app" className="border border-line p-6">
            <div className="flex items-center gap-4">
              <Image
                src={partner.icon.src}
                alt=""
                width={56}
                height={56}
                unoptimized
                className="rounded-2xl shadow-sm size-14 shrink-0"
              />
              <h2 id="get-the-app" className="font-display text-2xl">
                {t("Get the {name} app", { name: partner.name })}
              </h2>
            </div>
            <dl className="mt-4 flex flex-col divide-y divide-line text-sm">
              {partner.facts.map((f) => (
                <div key={f.label} className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-soft">{t(f.label)}</dt>
                  <dd className="text-end">{t(f.value)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-ink-soft">{t("Publisher")}</dt>
                <dd className="text-end">{partner.publisher}</dd>
              </div>
            </dl>
            <div className="mt-5">
              <StoreButtons partner={partner} />
            </div>
          </section>
          <section aria-labelledby="requirements" className="border border-line p-6">
            <h2 id="requirements" className="font-display text-2xl">
              {t("What you need")}
            </h2>
            <dl className="mt-4 flex flex-col gap-4 text-sm">
              {partner.requirements.map((r) => (
                <div key={r.platform}>
                  <dt className="font-medium">{t(r.platform)}</dt>
                  {r.needs.map((need) => (
                    <dd key={need} className="mt-1 text-ink-soft">
                      {t(need)}
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
