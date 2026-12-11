import type { Metadata } from "next";
import Image from "next/image";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { brand } from "@/config/brand";
import { PARTNERS } from "@/config/partners";
import { Link as NextLink } from "@/i18n/client";
import { getT, languageAlternates } from "@/i18n/server";

/** Title, description and canonical URL for the partners list. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Partners"),
    description: t("Services that work with {name} to help merchants sell.", { name: brand.name }),
    alternates: await languageAlternates("/partners"),
  };
}

/** Every Texora partner, each linking to its own page. */
export default async function Page() {
  const t = await getT();
  return (
    <div className="container-page pt-6 pb-24">
      <Breadcrumbs
        items={[
          { label: t("Home"), href: "/" },
          { label: t("Partners"), href: "/partners" },
        ]}
      />
      <h1 className="mt-8 font-display text-5xl">{t("Partners")}</h1>
      <p className="mt-4 max-w-prose text-ink-soft">
        {t("Services that work with {name} to help merchants sell.", { name: brand.name })}
      </p>
      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {PARTNERS.map((p) => (
          <li key={p.slug}>
            <NextLink
              href={`/partners/${p.slug}`}
              className="group flex h-full flex-col gap-2 border border-line bg-surface p-6 transition-colors hover:border-ink"
            >
              <Image
                src={p.icon.src}
                alt=""
                width={64}
                height={64}
                unoptimized
                className="rounded-2xl mb-2 size-16"
              />
              <span className="text-label text-ink-subtle">{t(p.service)}</span>
              <span className="font-display text-3xl">{p.name}</span>
              <span className="text-ink-soft">{t(p.summary)}</span>
              <span className="mt-auto pt-4 text-label underline underline-offset-4">
                {t("Learn more")}
              </span>
            </NextLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
