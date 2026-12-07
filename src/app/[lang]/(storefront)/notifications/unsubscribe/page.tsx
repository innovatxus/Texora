import type { Metadata } from "next";
import { Suspense } from "react";
import { UnsubscribeAlerts } from "@/components/marketing/UnsubscribeAlerts";
import { Skeleton } from "@/components/primitives";
import { getT } from "@/i18n/server";

/** Unsubscribe pages are never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Stop product alerts"),
    robots: { index: false, follow: false },
  };
}

async function Unsubscribe({ searchParams }: PageProps<"/[lang]/notifications/unsubscribe">) {
  const t = await getT();
  const query = await searchParams;
  const email = typeof query.email === "string" ? query.email : "";
  const token = typeof query.t === "string" ? query.t : "";
  if (!email || !token) {
    return (
      <p className="mt-4 text-ink-soft">
        {t("This link is incomplete. Use the “Stop these emails” link in your email.")}
      </p>
    );
  }
  return (
    <>
      <p className="mt-4 text-ink-soft">
        {t("Stop back-in-stock and price-drop alerts for")}{" "}
        <strong className="text-ink">{email}</strong>
        {t("? This doesn't affect order emails.")}
      </p>
      <div className="mt-8">
        <UnsubscribeAlerts email={email} token={token} />
      </div>
    </>
  );
}

/** Stop product alerts for the email in a signed link. */
export default async function Page(props: PageProps<"/[lang]/notifications/unsubscribe">) {
  const t = await getT();
  return (
    <div className="container-page max-w-2xl pt-10 pb-24">
      <h1 className="font-display text-5xl">{t("Product alerts")}</h1>
      <Suspense fallback={<Skeleton className="mt-4 h-24" />}>
        <Unsubscribe {...props} />
      </Suspense>
    </div>
  );
}
