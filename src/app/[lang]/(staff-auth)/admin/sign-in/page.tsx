import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth/SignInForm";
import { Skeleton } from "@/components/primitives";
import { isStaffRole } from "@/lib/auth/rbac";
import { getSession } from "@/lib/auth/session";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Back office sign in") };
}

async function Form({ searchParams }: PageProps<"/[lang]/admin/sign-in">) {
  const t = await getT();
  const [{ next, reset }, session] = await Promise.all([searchParams, getSession()]);
  // Already signed in as a team member: straight to the back office.
  if (session && isStaffRole(session.role)) redirect("/admin");
  return (
    <SignInForm
      staff
      next={typeof next === "string" ? next : null}
      {...(reset === "1" ? { notice: t("Password changed. Sign in with your new password.") } : {})}
    />
  );
}

/** `/admin/sign-in`: the team's sign-in for the back office (staff roles only). */
export default async function Page(props: PageProps<"/[lang]/admin/sign-in">) {
  const t = await getT();
  return (
    <div className="container-page flex justify-center pt-12 pb-24">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl lg:text-5xl">{t("Back office sign in")}</h1>
        <p className="mt-4 text-ink-soft">
          {t("For the Texora team: owners, admins, managers and staff.")}
        </p>
        <div className="mt-8">
          <Suspense fallback={<Skeleton className="h-80" />}>
            <Form {...props} />
          </Suspense>
        </div>
        <p className="mt-8 text-sm text-ink-soft">
          {t(
            "New to the team? Ask an admin to invite you; the invitation email lets you set your password.",
          )}
        </p>
      </div>
    </div>
  );
}
