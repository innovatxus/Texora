import { ErrorState } from "@/components/feedback/ErrorState";
import { Logo } from "@/components/navigation/Logo";
import { ButtonLink } from "@/components/primitives";
import { POPULAR_CATEGORIES } from "@/config/navigation";
import { getT } from "@/i18n/server";

/** Branded 404 page with links back into the shop. */
export default async function NotFound() {
  const t = await getT();
  return (
    <div className="flex flex-1 flex-col">
      <header className="container-page flex h-20 items-center border-b border-line">
        <Logo />
      </header>
      <main id="main" className="flex flex-1 flex-col">
        <ErrorState
          layout="page"
          eyebrow={t("Error 404")}
          title={t("We can't find that page")}
          description={
            <>
              <p>It may have moved, or the link may be out of date. Try one of these instead:</p>
              <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2">
                {POPULAR_CATEGORIES.map((c) => (
                  <li key={c.href}>
                    <a href={c.href} className="text-ink underline underline-offset-4">
                      {c.label}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          }
          actions={<ButtonLink href="/">{t("Go to the homepage")}</ButtonLink>}
        />
      </main>
    </div>
  );
}
