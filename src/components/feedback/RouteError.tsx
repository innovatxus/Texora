"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button, ButtonLink } from "@/components/primitives";
import { useT } from "@/i18n/client";

/**
 * What an error boundary shows: a message in the visitor's language, a retry,
 * and a way back to the start of the area they were in (shop, checkout,
 * merchant portal or back office), keeping that area's header and menu.
 */
export function RouteError({
  error,
  reset,
  home,
  homeLabel,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  home: string;
  homeLabel: string;
}) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      layout="page"
      eyebrow={t("Error 500")}
      title={t("Something went wrong")}
      description={
        <>
          <p>{t("We couldn't load this page. Please try again in a moment.")}</p>
          {error.digest && (
            <p className="mt-2 text-xs text-ink-subtle">
              {t("Reference: {code}", { code: error.digest })}
            </p>
          )}
        </>
      }
      actions={
        <>
          <Button onClick={reset}>{t("Try again")}</Button>
          <ButtonLink href={home} variant="secondary">
            {t(homeLabel)}
          </ButtonLink>
        </>
      }
    />
  );
}
