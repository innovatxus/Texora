import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/AccountForms";
import { Skeleton } from "@/components/primitives";
import { checkResetCode } from "@/lib/account/auth-service";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Choose a new password"),
    robots: { index: false, follow: false },
  };
}

async function Expired() {
  const t = await getT();
  return (
    <p role="alert" className="text-lg">
      {t("That reset link has expired.")}{" "}
      <NextLink href="/auth/forgot-password" className="underline underline-offset-4">
        {t("Request a new one")}
      </NextLink>
      .
    </p>
  );
}

async function Content({ searchParams }: PageProps<"/[lang]/auth/reset-password">) {
  const { oobCode } = await searchParams;
  if (typeof oobCode !== "string" || !oobCode) return <Expired />;
  // Checking the code doesn't use it up, so rendering (or prefetching) is safe.
  if (!(await checkResetCode(oobCode))) return <Expired />;
  return <ResetPasswordForm oobCode={oobCode} />;
}

/** `/auth/reset-password?oobCode=…`: choose a new password from the emailed link. */
export default async function Page(props: PageProps<"/[lang]/auth/reset-password">) {
  const t = await getT();
  return (
    <div className="container-page flex justify-center pt-12 pb-24">
      <div className="w-full max-w-md">
        <h1 className="font-display text-5xl">{t("Choose a new password")}</h1>
        <p className="mt-4 text-ink-soft">{t("You'll be signed out on every device.")}</p>
        <div className="mt-8">
          <Suspense fallback={<Skeleton className="h-72" />}>
            <Content {...props} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
