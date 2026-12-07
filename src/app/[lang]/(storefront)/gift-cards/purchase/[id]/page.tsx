import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PendingCardPayment } from "@/components/checkout/PendingCardPayment";
import { CheckIcon } from "@/components/icons";
import { ButtonLink, Skeleton } from "@/components/primitives";
import { clientEnv } from "@/lib/env/client";
import { getGiftCardPurchase } from "@/lib/giftcards/service";
import { verifyToken } from "@/lib/orders/token";
import { getT } from "@/i18n/server";
import type { Translator } from "@/i18n/translate";

/** Purchase pages are private: never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Your e-gift card"),
    robots: { index: false, follow: false },
  };
}

const longDate: Intl.DateTimeFormatOptions = {
  month: "long",
  day: "numeric",
  year: "numeric",
  // A calendar day (YYYY-MM-DD at noon UTC), so UTC shows the same date.
  timeZone: "UTC",
};
const formatDay = (t: Translator, yyyyMmDd: string) =>
  t.date(new Date(`${yyyyMmDd}T12:00:00Z`), longDate);

async function Purchase({ params, searchParams }: PageProps<"/[lang]/gift-cards/purchase/[id]">) {
  const t = await getT();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  await connection();
  const token = typeof query.t === "string" ? query.t : null;
  if (!verifyToken("gift-card-purchase", id, token)) notFound();
  const purchase = await getGiftCardPurchase(id);
  if (!purchase) notFound();

  const returnUrl = new URL(`/gift-cards/purchase/${id}`, clientEnv.NEXT_PUBLIC_SITE_URL);
  returnUrl.searchParams.set("t", token ?? "");

  return (
    <div className="container-page max-w-2xl pt-10 pb-24">
      {purchase.status === "pending_payment" ? (
        <>
          <h1 className="font-display text-5xl">{t("Complete your payment")}</h1>
          <p className="mt-4 text-ink-soft">
            {t("{amount} e-gift card for", { amount: t.money(purchase.amount) })}{" "}
            {purchase.recipientName}.
          </p>
          <div className="mt-8">
            <PendingCardPayment orderId={purchase.id} amount={purchase.amount} />
          </div>
        </>
      ) : purchase.status === "cancelled" ? (
        <>
          <h1 className="font-display text-5xl">{t("Payment didn't go through")}</h1>
          <p className="mt-4 text-ink-soft">{t("You haven't been charged. Please try again.")}</p>
          <ButtonLink href="/gift-cards/buy" className="mt-8">
            {t("Try again")}
          </ButtonLink>
        </>
      ) : (
        <>
          <p className="flex items-center gap-2 text-label text-success">
            <CheckIcon /> {t("Payment received")}
          </p>
          <h1 className="mt-3 font-display text-5xl">{t("Your gift is on its way")}</h1>
          <p className="mt-4 text-lg text-ink-soft">
            {purchase.status === "delivered"
              ? t("We emailed {recipientName}'s {value2} gift card to {recipientEmail}.", {
                  recipientName: purchase.recipientName,
                  value2: t.money(purchase.amount),
                  recipientEmail: purchase.recipientEmail,
                })
              : t(
                  "We'll email a {value1} gift card to {recipientName} ({recipientEmail}) on {value4}.",
                  {
                    value1: t.money(purchase.amount),
                    recipientName: purchase.recipientName,
                    recipientEmail: purchase.recipientEmail,
                    value4: formatDay(t, purchase.deliverOn),
                  },
                )}{" "}
            {t("Your receipt is on its way to")} {purchase.purchaserEmail}.
          </p>
          <ButtonLink href="/" variant="secondary" className="mt-8">
            {t("Continue shopping")}
          </ButtonLink>
        </>
      )}
    </div>
  );
}

/** E-gift card purchase status, streamed because it depends on the signed link. */
export default function Page(props: PageProps<"/[lang]/gift-cards/purchase/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="container-page max-w-2xl pt-10 pb-24">
          <Skeleton className="h-12 w-80" />
          <Skeleton className="mt-8 h-64" />
        </div>
      }
    >
      <Purchase {...props} />
    </Suspense>
  );
}
