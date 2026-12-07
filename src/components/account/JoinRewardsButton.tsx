"use client";

import { useState } from "react";
import { FormMessage } from "@/components/merchant/forms/ErrorSummary";
import { Button } from "@/components/primitives";
import { joinRewardsAction } from "@/lib/account/actions/auth";
import { useRouter, useT } from "@/i18n/client";

/** Joins rewards in one click; the page refreshes to show the membership. */
export function JoinRewardsButton() {
  const t = useT();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        className="self-start"
        loading={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          const result = await joinRewardsAction({});
          setPending(false);
          if (result.ok) router.refresh();
          else setError(result.error.message);
        }}
      >
        {t("Join rewards")}
      </Button>
      {error && <FormMessage>{error}</FormMessage>}
    </div>
  );
}
