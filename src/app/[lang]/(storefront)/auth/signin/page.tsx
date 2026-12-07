import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth/SignInForm";
import { Skeleton } from "@/components/primitives";
import { brand } from "@/config/brand";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

/** Sign-in pages are never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Sign in"),
    robots: { index: false, follow: false },
  };
}

async function Form({ searchParams }: PageProps<"/[lang]/auth/signin">) {
  const t = await getT();
  const { next, reset } = await searchParams;
  const nextPath = typeof next === "string" ? next : null;
  return (
    <>
      <SignInForm
        next={nextPath}
        {...(reset ? { notice: t("Password changed. Sign in with your new password.") } : {})}
      />
      <p className="mt-8 border-t border-line pt-6 text-sm">
        {t("New to")} {brand.name}?{" "}
        <NextLink
          href={nextPath ? `/auth/register?next=${encodeURIComponent(nextPath)}` : "/auth/register"}
          className="font-medium underline underline-offset-4"
        >
          {t("Create an account")}
        </NextLink>
      </p>
      <p className="mt-3 text-sm text-ink-soft">
        {t("Selling on")} {brand.name}?{" "}
        <NextLink href="/merchant/sign-in" className="text-ink underline underline-offset-4">
          {t("Merchant sign in")}
        </NextLink>
      </p>
    </>
  );
}

/** The shop's sign-in, for shoppers only: merchants and the team have their own. */
export default async function Page(props: PageProps<"/[lang]/auth/signin">) {
  const t = await getT();
  return (
    <div className="container-page flex justify-center pt-12 pb-24">
      <div className="w-full max-w-md">
        <h1 className="font-display text-5xl">{t("Sign in")}</h1>
        <p className="mt-4 text-ink-soft">
          {t("Sign in to your {name} account.", { name: brand.name })}
        </p>
        <div className="mt-8">
          <Suspense fallback={<Skeleton className="h-72" />}>
            <Form {...props} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
