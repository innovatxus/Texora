import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/merchant/auth/RecoveryForms";
import { Skeleton } from "@/components/primitives";
import { checkPasswordResetCode } from "@/lib/merchant/account-service";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Choose a new password") };
}

async function Expired() {
  const t = await getT();
  return (
    <p role="alert" className="text-lg">
      {t("That reset link has expired.")}{" "}
      <NextLink href="/merchant/forgot-password" className="underline underline-offset-4">
        {t("Request a new one")}
      </NextLink>
      .
    </p>
  );
}

async function Content({ searchParams }: PageProps<"/[lang]/merchant/reset-password">) {
  const { oobCode } = await searchParams;
  if (typeof oobCode !== "string" || !oobCode) return <Expired />;
  // Checking the code doesn't use it up, so rendering (or prefetching) is safe.
  if (!(await checkPasswordResetCode(oobCode))) return <Expired />;
  return <ResetPasswordForm oobCode={oobCode} />;
}

/** `/merchant/reset-password?oobCode=…`: choose a new password (journey §5). */
export default async function Page(props: PageProps<"/[lang]/merchant/reset-password">) {
  const t = await getT();
  return (
    <div className="container-page flex justify-center pt-12 pb-24">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl lg:text-5xl">{t("Choose a new password")}</h1>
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
