import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/AccountForms";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Forgot your password"),
    robots: { index: false, follow: false },
  };
}

export default async function Page() {
  const t = await getT();
  return (
    <div className="container-page flex justify-center pt-12 pb-24">
      <div className="w-full max-w-md">
        <h1 className="font-display text-5xl">{t("Forgot your password?")}</h1>
        <p className="mt-4 text-ink-soft">
          {t("Enter your email and we'll send you a link to choose a new one.")}
        </p>
        <div className="mt-8">
          <ForgotPasswordForm />
        </div>
      </div>
    </div>
  );
}
