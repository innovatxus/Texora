"use client";

import { TIME_ZONE } from "@/config/locale";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/primitives";
import { checkGiftCardBalance } from "@/lib/giftcards/actions";
import { useT } from "@/i18n/client";

type Balance = {
  last4: string;
  balance: number;
  status: "active" | "redeemed" | "disabled" | "expired";
  expiresAt: string | null;
};

const dateFormat: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  month: "long",
  day: "numeric",
  year: "numeric",
};

/** Gift card number entry that shows the remaining balance and expiry. */
export function GiftCardBalanceForm() {
  const t = useT();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Balance | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    setResult(null);
    const response = await checkGiftCardBalance({ code });
    setPending(false);
    if (response.ok) {
      setError(null);
      setResult(response.data);
      return;
    }
    setError(response.error.fieldErrors?.code?.[0] ?? response.error.message);
  };

  return (
    <div className="flex flex-col gap-5">
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4 sm:flex-row sm:items-start"
      >
        <Input
          id="gift-card-code"
          label={t("Gift card number")}
          autoComplete="off"
          spellCheck={false}
          placeholder={t("TXGC-XXXX-XXXX-XXXX")}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={error ?? undefined}
          className="sm:flex-1"
        />
        <Button type="submit" variant="secondary" loading={pending} className="sm:mt-7">
          {t("Check balance")}
        </Button>
      </form>
      <div aria-live="polite">
        {result && (
          <div className="bg-surface p-5 text-sm">
            <p className="text-ink-soft">{t("Card ending {last4}", { last4: result.last4 })}</p>
            <p className="mt-1 font-display text-4xl tabular-nums">{t.money(result.balance)}</p>
            <p className="mt-2 text-ink-soft">
              {result.status === "expired"
                ? t("This card has expired.")
                : result.status === "redeemed" || result.balance === 0
                  ? t("This card has been fully used.")
                  : result.expiresAt
                    ? t("Available to spend until {value1}.", {
                        value1: t.date(new Date(result.expiresAt), dateFormat),
                      })
                    : t("Available to spend.")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
