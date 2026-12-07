"use client";

import { useState } from "react";
import { FormMessage } from "@/components/merchant/forms/ErrorSummary";
import { Button } from "@/components/primitives";
import { setShopOpenAction } from "@/lib/merchant/actions/shop";
import { useRouter, useT } from "@/i18n/client";

/** Close the shop (hidden at once, reopen within 30 days) or reopen it. */
export function ShopOpenToggle({
  shopId,
  closed,
  reopenUntil,
}: {
  shopId: string;
  closed: boolean;
  reopenUntil: string | null;
}) {
  const t = useT();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    if (
      !closed &&
      !window.confirm(
        "Close your shop? Your products are hidden immediately. You can reopen within 30 days.",
      )
    ) {
      return;
    }
    setPending(true);
    setError(null);
    const result = await setShopOpenAction({ shopId, open: closed });
    setPending(false);
    if (!result.ok) setError(result.error.message);
    else router.refresh();
  };

  return (
    <section
      aria-labelledby="close-title"
      className="flex flex-col items-start gap-3 border-t border-line pt-8"
    >
      <h2 id="close-title" className="font-display text-2xl">
        {closed ? t("Reopen your shop") : t("Close your shop")}
      </h2>
      <p className="text-sm text-ink-soft">
        {closed
          ? t("Your shop is closed. You can reopen it until {reopenUntil}.", {
              reopenUntil: reopenUntil ?? "",
            })
          : t("Closing hides your shop and products from shoppers straight away.")}
      </p>
      <Button variant={closed ? "primary" : "secondary"} onClick={toggle} loading={pending}>
        {closed ? t("Reopen shop") : t("Close shop")}
      </Button>
      {error && <FormMessage>{error}</FormMessage>}
    </section>
  );
}
