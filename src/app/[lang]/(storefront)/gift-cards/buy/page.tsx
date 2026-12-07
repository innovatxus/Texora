import type { Metadata } from "next";
import { GiftCardPurchaseForm } from "@/components/giftcards/GiftCardPurchaseForm";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { cardPaymentsEnabled } from "@/lib/payments/provider";
import { getT, languageAlternates } from "@/i18n/server";

/** Title and canonical URL for the e-gift card form. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Send an e-gift card"),
    alternates: await languageAlternates("/gift-cards/buy"),
  };
}

/** E-gift card purchase form. Disabled with an explanation when card payments aren't configured. */
export default async function Page() {
  const t = await getT();
  return (
    <div className="container-page pt-6 pb-24">
      <Breadcrumbs
        items={[
          { label: t("Gift cards"), href: "/gift-cards" },
          { label: t("Send an e-gift card"), href: "/gift-cards/buy" },
        ]}
      />
      <h1 className="mt-8 font-display text-5xl">{t("Send an e-gift card")}</h1>
      <p className="mt-4 max-w-prose text-ink-soft">
        {t("We email the card to the recipient on the day you choose, and send you a receipt.")}
      </p>
      <div className="mt-10">
        <GiftCardPurchaseForm available={cardPaymentsEnabled()} />
      </div>
    </div>
  );
}
