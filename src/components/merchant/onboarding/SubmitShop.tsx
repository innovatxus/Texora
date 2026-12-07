"use client";

import { useState } from "react";
import { FormMessage } from "@/components/merchant/forms/ErrorSummary";
import { Button } from "@/components/primitives";
import { submitShopAction } from "@/lib/merchant/actions/shop";
import { useRouter, useT } from "@/i18n/client";

/** "Submit for review": disabled while anything blocks it, naming what's missing underneath. */
export function SubmitShop({ shopId, missing }: { shopId: string; missing: readonly string[] }) {
  const t = useT();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = missing.length > 0;

  const submit = async () => {
    setPending(true);
    setError(null);
    const result = await submitShopAction({ shopId });
    if (!result.ok) {
      setPending(false);
      setError(result.error.message);
      return;
    }
    router.replace(result.data.redirectTo);
    router.refresh();
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        size="lg"
        onClick={submit}
        loading={pending}
        disabled={blocked}
        aria-describedby={blocked ? "submit-blocked" : undefined}
      >
        {t("Submit for review")}
      </Button>
      {blocked && (
        <p id="submit-blocked" className="text-sm text-warning">
          {t("You can submit once you've done this:")} {missing.join(", ").toLowerCase()}.
        </p>
      )}
      {error && <FormMessage>{error}</FormMessage>}
    </div>
  );
}
