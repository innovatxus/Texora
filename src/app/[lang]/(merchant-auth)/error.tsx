"use client";

import { RouteError } from "@/components/feedback/RouteError";

/** Error boundary for merchant sign-in, registration and password pages. */
export default function MerchantAuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError error={error} reset={reset} home="/merchant/sign-in" homeLabel="Back to sign in" />
  );
}
