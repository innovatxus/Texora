"use client";

import { RouteError } from "@/components/feedback/RouteError";

/** Error boundary for checkout: retry, or back to the bag (nothing is charged twice). */
export default function CheckoutError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError error={error} reset={reset} home="/bag" homeLabel="Back to bag" />;
}
