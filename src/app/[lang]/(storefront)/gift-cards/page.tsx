import type { Metadata } from "next";
import { GiftCardBalanceForm } from "@/components/giftcards/GiftCardBalanceForm";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { ButtonLink, Link } from "@/components/primitives";
import { brand } from "@/config/brand";
import { getT, languageAlternates } from "@/i18n/server";

/** Title, description and canonical URL for the gift cards page. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Gift cards"),
    description: `Send a ${brand.name} e-gift card by email, or check the balance of a card.`,
    alternates: await languageAlternates("/gift-cards"),
  };
}

/** Gift cards landing: send an e-gift card, or check a card's balance. */
export default async function Page() {
  const t = await getT();
  return (
    <div className="container-page pt-6 pb-24">
      <Breadcrumbs items={[{ label: t("Gift cards"), href: "/gift-cards" }]} />
      <div className="mt-8 grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="send-title">
          <h1 className="font-display text-5xl">{t("Gift cards")}</h1>
          <p className="mt-4 max-w-prose text-ink-soft">
            {t(
              "The easy way to get the fit right. Send an e-gift card from EGP 250 to EGP 25,000 with your own message, today or on the day that matters.",
            )}
          </p>
          <div className="mt-8 flex aspect-[1.586] max-w-md flex-col justify-between bg-brand p-8 text-canvas">
            <span className="font-display text-2xl tracking-[0.28em] uppercase">{brand.name}</span>
            <span className="font-display text-5xl">{t("E-gift card")}</span>
          </div>
          <h2 id="send-title" className="sr-only">
            {t("Send an e-gift card")}
          </h2>
          <ButtonLink href="/gift-cards/buy" size="lg" className="mt-8">
            {t("Send an e-gift card")}
          </ButtonLink>
        </section>

        <div className="flex flex-col gap-10">
          <section id="balance" aria-labelledby="balance-title" className="scroll-mt-24">
            <h2 id="balance-title" className="font-display text-3xl">
              {t("Check your balance")}
            </h2>
            <p className="mt-3 text-sm text-ink-soft">
              {t("Enter the number from your gift card email.")}
            </p>
            <div className="mt-6">
              <GiftCardBalanceForm />
            </div>
          </section>

          <section aria-labelledby="gc-faq" className="bg-surface p-6 text-sm">
            <h2 id="gc-faq" className="text-label">
              {t("Good to know")}
            </h2>
            <ul className="mt-4 flex list-disc flex-col gap-2 ps-5 text-ink-soft">
              <li>{t("Use your gift card at checkout, across as many orders as you like.")}</li>
              <li>{t("Gift cards are valid for five years and can't be exchanged for cash.")}</li>
              <li>
                {t("Lost your gift card email?")}{" "}
                <Link href="/help/contact">{t("Contact us")}</Link>{" "}
                {t("with the buyer's email and we'll help.")}
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
