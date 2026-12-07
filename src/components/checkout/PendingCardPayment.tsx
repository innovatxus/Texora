"use client";

import { useState } from "react";
import { Button } from "@/components/primitives";
import { PaymentMarks } from "@/components/commerce/PaymentMarks";
import { useStoredItem } from "@/lib/storage/hooks";
import { paymentLinkItem } from "@/lib/storage/items";
import { useT } from "@/i18n/client";

/** Only Paymob's own checkout is ever opened from the stored link. */
const isPaymobCheckout = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && /(^|\.)paymob\.com$/.test(url.hostname);
  } catch {
    return false;
  }
};

/**
 * Completes an online payment: the review step handed this tab a link to
 * Paymob's hosted checkout (cards, Meeza, mobile wallets). Paymob returns
 * the shopper here; the page updates once Paymob confirms the payment.
 */
export function PendingCardPayment({ orderId, amount }: { orderId: string; amount: number }) {
  const t = useT();
  const checkoutUrl = useStoredItem(paymentLinkItem(orderId));
  const [leaving, setLeaving] = useState(false);
  if (checkoutUrl === undefined) return null;
  if (!checkoutUrl || !isPaymobCheckout(checkoutUrl)) {
    return (
      <p className="text-sm text-ink-soft">
        {t(
          "We're confirming your payment. This page updates when it's complete; refresh in a moment.",
        )}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <Button
        size="lg"
        loading={leaving}
        className="self-start"
        onClick={() => {
          setLeaving(true);
          window.location.assign(checkoutUrl);
        }}
      >
        {t("Pay {amount}", { amount: t.money(amount) })}
      </Button>
      <PaymentMarks />
      <p className="text-sm text-ink-soft">
        {t("You'll pay on Paymob's secure page by card or mobile wallet, then come back here.")}
      </p>
    </div>
  );
}
