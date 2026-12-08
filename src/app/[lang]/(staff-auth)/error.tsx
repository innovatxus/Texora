"use client";

import { RouteError } from "@/components/feedback/RouteError";

/** Error boundary for the team sign-in page. */
export default function StaffAuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError error={error} reset={reset} home="/admin/sign-in" homeLabel="Back to sign in" />
  );
}
