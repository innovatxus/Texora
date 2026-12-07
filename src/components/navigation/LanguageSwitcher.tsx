"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLanguageAction } from "@/i18n/actions";
import { useLocale } from "@/i18n/client";
import { localizePath, splitLocale, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

/**
 * English ⇄ العربية. Remembers the choice, then opens this same page in the
 * other language (a full load: the page's direction and fonts change).
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const other: Locale = locale === "ar" ? "en" : "ar";

  const change = () =>
    start(async () => {
      await setLanguageAction({ locale: other });
      // Read on click (not while rendering), so pages stay prerendered.
      const { path } = splitLocale(window.location.pathname);
      // A different root layout (language): Next.js loads the page fully.
      router.push(`${localizePath(path, other)}${window.location.search}`);
    });

  return (
    <button
      type="button"
      onClick={change}
      disabled={pending}
      lang={other}
      className={cn(
        "inline-flex min-h-11 items-center px-2 text-sm font-medium underline-offset-4 hover:underline disabled:opacity-60",
        className,
      )}
    >
      {other === "ar" ? "العربية" : "English"}
    </button>
  );
}
