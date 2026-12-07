import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { OrderLookupForm } from "@/components/orders/OrderLookupForm";
import { Link } from "@/components/primitives";
import { getT, languageAlternates } from "@/i18n/server";

/** Title, description and canonical URL for order lookup. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Track an order"),
    description: t("Find your order with its number and email to track it or start a return."),
    alternates: await languageAlternates("/orders/lookup"),
  };
}

/** Guest order lookup by order number and email. */
export default async function Page() {
  const t = await getT();
  return (
    <div className="container-page pt-6 pb-24">
      <Breadcrumbs
        items={[
          { label: t("Help"), href: "/help" },
          { label: t("Track an order"), href: "/orders/lookup" },
        ]}
      />
      <div className="mt-8 grid gap-12 md:grid-cols-2">
        <div className="max-w-md">
          <h1 className="font-display text-5xl">{t("Track an order")}</h1>
          <p className="mt-4 text-ink-soft">
            {t(
              "Enter your order number and email to see where your order is, or to start a return.",
            )}
          </p>
          <div className="mt-8">
            <OrderLookupForm />
          </div>
        </div>
        <aside className="self-start bg-surface p-6 text-sm md:mt-20">
          <h2 className="text-label">{t("Can't find your order number?")}</h2>
          <p className="mt-3 text-ink-soft">
            {t("It starts with TX- and is in the subject of your confirmation email. Still stuck?")}{" "}
            <Link href="/help/contact">{t("Contact us")}</Link> {t("and we'll find it for you.")}
          </p>
        </aside>
      </div>
    </div>
  );
}
