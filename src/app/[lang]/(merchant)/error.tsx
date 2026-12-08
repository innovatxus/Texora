"use client";

import { RouteError } from "@/components/feedback/RouteError";

/** Error boundary for the merchant portal, inside its header and menu. */
export default function MerchantError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError error={error} reset={reset} home="/merchant" homeLabel="Go to the dashboard" />
  );
}
