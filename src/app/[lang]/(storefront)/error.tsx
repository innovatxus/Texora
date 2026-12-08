"use client";

import { RouteError } from "@/components/feedback/RouteError";

/** Error boundary for storefront pages: branded message with a retry button. */
export default function StorefrontError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError error={error} reset={reset} home="/" homeLabel="Go to the homepage" />;
}
