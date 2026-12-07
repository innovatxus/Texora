import type { Metadata } from "next";
import { Suspense } from "react";
import { MerchantSignInForm } from "@/components/merchant/auth/MerchantSignInForm";
import { FormMessage } from "@/components/merchant/forms/ErrorSummary";
import { Skeleton } from "@/components/primitives";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Merchant sign in") };
}

async function Form({ searchParams }: PageProps<"/[lang]/merchant/sign-in">) {
  const t = await getT();
  const { next, reset } = await searchParams;
  return (
    <>
      {reset === "1" && (
        <div className="mb-6">
          <FormMessage tone="success">
            {t("Password changed. Sign in with your new password.")}
          </FormMessage>
        </div>
      )}
      <MerchantSignInForm next={typeof next === "string" ? next : null} />
    </>
  );
}

/** `/merchant/sign-in`: email or username plus password (journey §3). */
export default async function Page(props: PageProps<"/[lang]/merchant/sign-in">) {
  const t = await getT();
  return (
    <div className="container-page flex justify-center pt-12 pb-24">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl lg:text-5xl">{t("Merchant sign in")}</h1>
        <p className="mt-4 text-ink-soft">{t("Manage your shop, products and orders.")}</p>
        <div className="mt-8">
          <Suspense fallback={<Skeleton className="h-80" />}>
            <Form {...props} />
          </Suspense>
        </div>
        <p className="mt-8 text-sm text-ink-soft">
          {t("New here?")}{" "}
          <NextLink href="/merchant/register" className="text-ink underline underline-offset-4">
            {t("Open your shop")}
          </NextLink>
        </p>
        <p className="mt-3 text-sm text-ink-soft">
          {t("Shopping on Texora?")}{" "}
          <NextLink href="/auth/signin" className="text-ink underline underline-offset-4">
            {t("Sign in to your shopping account")}
          </NextLink>
        </p>
      </div>
    </div>
  );
}
