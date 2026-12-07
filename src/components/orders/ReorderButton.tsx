"use client";

import { Button } from "@/components/primitives";
import { useBagStore } from "@/stores/bag";
import { useRouter, useT } from "@/i18n/client";

/**
 * Puts an order's items back in the bag. The bag re-prices every line and
 * flags anything no longer available, so nothing stale reaches checkout.
 */
export function ReorderButton({
  lines,
}: {
  lines: ReadonlyArray<{ sku: string; productId: string; quantity: number }>;
}) {
  const t = useT();
  const router = useRouter();
  const add = useBagStore((s) => s.add);
  return (
    <Button
      type="button"
      variant="secondary"
      onClick={() => {
        for (const line of lines) add(line);
        router.push("/bag");
      }}
    >
      {t("Buy it again")}
    </Button>
  );
}
