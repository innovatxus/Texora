"use client";

import { RouteError } from "@/components/feedback/RouteError";

/** Error boundary for the back office, inside its header and menu. */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError error={error} reset={reset} home="/admin" homeLabel="Go to the dashboard" />;
}
