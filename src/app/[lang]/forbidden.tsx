import { ErrorState } from "@/components/feedback/ErrorState";
import { ButtonLink } from "@/components/primitives";
import { getT } from "@/i18n/server";

/** Shown when a signed-in user lacks the permission a page needs (403). */
export default async function Forbidden() {
  const t = await getT();
  return (
    <main className="flex flex-1 flex-col">
      <ErrorState
        layout="page"
        eyebrow={t("Error 403")}
        title={t("You don't have access to this page")}
        description={t(
          "Your account doesn't include permission for this area. If you think it should, ask an administrator.",
        )}
        actions={
          <>
            <ButtonLink href="/">{t("Go to the homepage")}</ButtonLink>
            <ButtonLink href="/account" variant="secondary">
              {t("Your account")}
            </ButtonLink>
          </>
        }
      />
    </main>
  );
}
