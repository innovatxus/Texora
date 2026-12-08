import type { Metadata } from "next";
import { Logo, SkipLink } from "@/components/navigation/Logo";
import { brand } from "@/config/brand";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { LanguageSwitcher } from "@/components/navigation/LanguageSwitcher";

/** Merchant sign-up, sign-in and recovery pages are never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Focused chrome for merchant account pages: logo, a way back, help. */
export default async function MerchantAuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <>
      <SkipLink />
      <header className="border-b border-line bg-canvas">
        <div className="container-page flex h-16 items-center justify-between gap-4 lg:h-20">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden text-label text-ink-soft sm:inline">{t("Merchants")}</span>
          </div>
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <NextLink
              href="/merchants"
              className="text-end text-sm leading-snug underline underline-offset-4"
            >
              {t("About selling on {name}", { name: brand.name })}
            </NextLink>
            <LanguageSwitcher />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      <footer className="border-t border-line">
        <p className="container-page py-6 text-xs text-ink-subtle">
          © {brand.name}
          {t(". Questions? Read")}{" "}
          <NextLink href="/help/merchants" className="underline underline-offset-4">
            {t("merchant help")}
          </NextLink>{" "}
          {t("or email")} {brand.support.email}.
        </p>
      </footer>
    </>
  );
}
