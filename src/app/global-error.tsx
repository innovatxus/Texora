"use client";

import { useEffect, useSyncExternalStore } from "react";
import { brand } from "@/config/brand";
import "@/styles/globals.css";

const TEXT = {
  en: {
    title: "Something went wrong",
    body: "Please try again in a moment.",
    retry: "Try again",
  },
  ar: {
    title: "حصلت مشكلة",
    body: "جرّب تاني كمان شوية.",
    retry: "جرّب تاني",
  },
} as const;

const noSubscription = () => () => {};

/**
 * Last-resort boundary when the root layout itself fails; renders its own
 * document, so it has no translations loaded: it reads the language from the
 * address (/ar) and carries its own few words.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const path = useSyncExternalStore(
    noSubscription,
    () => window.location.pathname,
    () => "",
  );
  const locale = /^\/ar(\/|$)/.test(path) ? "ar" : "en";
  useEffect(() => {
    console.error(error);
  }, [error]);
  const text = TEXT[locale];

  return (
    <html lang={locale === "ar" ? "ar-EG" : brand.locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body className="flex min-h-dvh flex-col items-center justify-center bg-canvas p-6 text-center text-ink">
        <p className="text-label text-ink-subtle">{brand.name}</p>
        <h1 className="mt-4 font-display text-4xl">{text.title}</h1>
        <p className="mt-4 max-w-md text-ink-soft">{text.body}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-8 h-12 bg-ink px-6 text-label text-surface"
        >
          {text.retry}
        </button>
      </body>
    </html>
  );
}
