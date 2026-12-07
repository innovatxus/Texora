import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RegisterForm, UpgradeForm } from "@/components/merchant/auth/RegisterForm";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { Skeleton } from "@/components/primitives";
import { brand } from "@/config/brand";
import { isStaffRole } from "@/lib/auth/rbac";
import { getSession } from "@/lib/auth/session";
import { getStoreSettings } from "@/lib/data/admin-records";
import { Link as NextLink } from "@/i18n/client";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Open your shop") };
}

/** Picks the form for whoever is visiting: new merchant, shopper upgrading, or neither. */
async function RegisterContent() {
  const t = await getT();
  // The session read marks this request-time, so it goes first.
  const session = await getSession();
  const settings = await getStoreSettings();

  if (session?.role === "vendor") redirect("/merchant");

  if (!settings.features.vendorMarketplace) {
    return (
      <p role="status" className="text-lg">
        {t("Merchant registration is paused. Check back soon or contact merchant support at")}{" "}
        {brand.support.email}.
      </p>
    );
  }

  if (session && isStaffRole(session.role)) {
    return (
      <div className="flex flex-col items-start gap-6">
        <p>
          {t("Staff accounts can't open a shop. Sign out and register with a different email.")}
        </p>
        <SignOutButton />
      </div>
    );
  }

  if (session) {
    return (
      <>
        <h1 className="font-display text-4xl lg:text-5xl">{t("Add a shop to your account")}</h1>
        <p className="mt-4 text-ink-soft">
          {t(
            "Choose a username for your merchant account. You'll keep shopping with the same sign-in.",
          )}
        </p>
        <div className="mt-8">
          <UpgradeForm email={session.email ?? ""} />
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="font-display text-4xl lg:text-5xl">{t("Open your shop")}</h1>
      <p className="mt-4 text-ink-soft">
        {t(
          "Create your merchant account. Next you'll set up your shop: branding, locations and policies.",
        )}
      </p>
      <div className="mt-8">
        <RegisterForm />
      </div>
      <p className="mt-8 text-sm text-ink-soft">
        {t("Already have a merchant account?")}{" "}
        <NextLink href="/merchant/sign-in" className="text-ink underline underline-offset-4">
          {t("Sign in")}
        </NextLink>
        {t(". Shopping with {name} already?", { name: brand.name })}{" "}
        <NextLink
          href="/merchant/sign-in?next=/merchant/register"
          className="text-ink underline underline-offset-4"
        >
          {t("Sign in first")}
        </NextLink>{" "}
        {t("to add a shop to that account.")}
      </p>
    </>
  );
}

/** `/merchant/register`: new merchant accounts, and shoppers adding a shop (journey §2). */
export default function Page() {
  return (
    <div className="container-page flex justify-center pt-12 pb-24">
      <div className="w-full max-w-lg">
        <Suspense fallback={<Skeleton className="h-[36rem]" />}>
          <RegisterContent />
        </Suspense>
      </div>
    </div>
  );
}
