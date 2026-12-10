import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { HydrationMarker } from "@/components/HydrationMarker";
import { NewVersionReload } from "@/components/NewVersionReload";
import { lang } from "next/root-params";
import { brand } from "@/config/brand";
import { catalogueFor } from "@/i18n/catalogue";
import { LocaleProvider } from "@/i18n/client";
import { DEFAULT_LOCALE, dirFor, HTML_LANG, isLocale, LOCALES } from "@/i18n/config";
import { createTranslator } from "@/i18n/translate";
import { GOOGLE_TAG_ID } from "@/lib/analytics/google-tag";
import { consentDefaultsScript } from "@/lib/analytics/consent-mode";
import { clientEnv } from "@/lib/env/client";
import { cn } from "@/lib/utils/cn";
import { fontDisplay, fontDisplayArabic, fontSans, fontSansArabic } from "@/styles/fonts";
import "@/styles/globals.css";

/** Site-wide metadata defaults: base URL, title template and description, per language. */
export async function generateMetadata(): Promise<Metadata> {
  const value = await lang();
  const locale = isLocale(value) ? value : DEFAULT_LOCALE;
  const t = createTranslator(locale, catalogueFor(locale));
  return {
    metadataBase: new URL(clientEnv.NEXT_PUBLIC_SITE_URL),
    title: {
      default: brand.name,
      template: `%s | ${brand.name}`,
    },
    description: t(brand.description),
    applicationName: brand.name,
    // Added to an iPhone's home screen, it opens full screen under this name.
    appleWebApp: { capable: true, title: brand.name, statusBarStyle: "default" },
    // The share image is app/opengraph-image.jpg and app/twitter-image.jpg (the home hero),
    // used everywhere a page doesn't set its own (products and shops show theirs).
    openGraph: {
      siteName: brand.name,
      type: "website",
      locale: locale === "ar" ? "ar_EG" : "en_EG",
      alternateLocale: locale === "ar" ? "en_EG" : "ar_EG",
    },
    twitter: { card: "summary_large_image" },
  };
}

/** Browser theme colour and colour scheme. */
export const viewport: Viewport = {
  themeColor: brand.themeColor,
  colorScheme: "light",
};

/** Both languages are prerendered: English at the bare URL, Arabic under /ar. */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ lang: locale }));
}

/**
 * Root HTML document: language and direction (Arabic is right to left), fonts,
 * translations for Client Components and the hydration marker used by tests.
 * With a Google tag configured, Consent Mode's denied defaults are queued
 * before any other script runs (no request is made until consent).
 */
export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const value = await lang();
  const locale = isLocale(value) ? value : DEFAULT_LOCALE;
  return (
    <html
      lang={HTML_LANG[locale]}
      dir={dirFor(locale)}
      className={cn(
        fontSans.variable,
        fontDisplay.variable,
        locale === "ar" && [fontSansArabic.variable, fontDisplayArabic.variable],
        "h-full",
      )}
    >
      <body className="flex min-h-full flex-col">
        {GOOGLE_TAG_ID && (
          <Script id="consent-mode-defaults" strategy="beforeInteractive">
            {consentDefaultsScript()}
          </Script>
        )}
        <LocaleProvider locale={locale} catalogue={catalogueFor(locale)}>
          {children}
        </LocaleProvider>
        <HydrationMarker />
        <NewVersionReload />
      </body>
    </html>
  );
}
