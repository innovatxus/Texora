import type { Metadata } from "next";
import { LanguageSwitcher } from "@/components/navigation/LanguageSwitcher";
import { Logo, SkipLink } from "@/components/navigation/Logo";
import { brand } from "@/config/brand";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

/** The back office sign-in is never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Focused chrome for the team's sign-in: logo, "Back office", a way back to the shop. */
export default async function StaffAuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <>
      <SkipLink />
      <header className="border-b border-line bg-canvas">
        <div className="container-page flex h-16 items-center justify-between gap-4 lg:h-20">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden text-label text-ink-soft sm:inline">{t("Back office")}</span>
          </div>
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <NextLink
              href="/"
              className="text-end text-sm leading-snug underline underline-offset-4"
            >
              {t("Go to the shop")}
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
          {t(". For the {name} team only. Access is logged.", { name: brand.name })}
        </p>
      </footer>
    </>
  );
}
