import { ErrorState } from "@/components/feedback/ErrorState";
import { ButtonLink } from "@/components/primitives";
import { SIGN_IN_PATH } from "@/lib/auth/access";
import { getT } from "@/i18n/server";

/** Shown when a page needs a signed-in user (401). */
export default async function Unauthorized() {
  const t = await getT();
  return (
    <main className="flex flex-1 flex-col">
      <ErrorState
        layout="page"
        eyebrow={t("Error 401")}
        title={t("Please sign in")}
        description={t("You need to be signed in to see this page.")}
        actions={
          <>
            <ButtonLink href={SIGN_IN_PATH}>{t("Sign in")}</ButtonLink>
            <ButtonLink href="/" variant="secondary">
              {t("Continue shopping")}
            </ButtonLink>
          </>
        }
      />
    </main>
  );
}
