"use client";

import NextLink from "next/link";
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";
import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from "react";
import { DEFAULT_LOCALE, localizePath, splitLocale, type Locale } from "./config";
import { createTranslator, type Catalogue, type Translator, type Values } from "./translate";

const LocaleContext = createContext<{ locale: Locale; catalogue: Catalogue }>({
  locale: DEFAULT_LOCALE,
  catalogue: {},
});

/** Set once by the root layout: the page's language and its translations. */
export function LocaleProvider({
  locale,
  catalogue,
  children,
}: {
  locale: Locale;
  catalogue: Catalogue;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ locale, catalogue }), [locale, catalogue]);
  return <LocaleContext value={value}>{children}</LocaleContext>;
}

/** The page's language in Client Components. */
export function useLocale(): Locale {
  return useContext(LocaleContext).locale;
}

/** The translator for Client Components: `const t = useT(); t("Add to bag")`. */
export function useT(): Translator {
  const { locale, catalogue } = useContext(LocaleContext);
  return useMemo(() => createTranslator(locale, catalogue), [locale, catalogue]);
}

type Href = ComponentProps<typeof NextLink>["href"];

/** A site link in the page's language (`/men` is `/ar/men` on Arabic pages). */
export function localizeHref(href: Href, locale: Locale): Href {
  if (typeof href === "string") return localizePath(href, locale);
  if (href.pathname) return { ...href, pathname: localizePath(href.pathname, locale) };
  return href;
}

/** `next/link` that keeps the visitor in their language. */
export function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  return <NextLink href={localizeHref(href, locale)} {...props} />;
}

/** `useRouter()` whose push, replace and prefetch keep the visitor in their language. */
export function useRouter(): ReturnType<typeof useNextRouter> {
  const router = useNextRouter();
  const locale = useLocale();
  return useMemo(
    () => ({
      ...router,
      push: (href, options) => router.push(localizePath(href, locale), options),
      replace: (href, options) => router.replace(localizePath(href, locale), options),
      prefetch: (href, options) => router.prefetch(localizePath(href, locale), options),
    }),
    [router, locale],
  );
}

/** The page's path without the language: `/ar/account` → `/account`, for active-link checks. */
export function usePathname(): string {
  return splitLocale(useNextPathname()).path;
}

/**
 * Translated text for components shared by server and client trees, where
 * neither `getT()` nor `useT()` fits: `<T>Free delivery</T>`.
 */
export function T({ children, values }: { children: string; values?: Values }) {
  return useT()(children, values);
}

/**
 * Translates text handed to a shared display component (a field's label or
 * error, a form message): strings from the catalogue, anything else as is.
 */
export function Tx({ children }: { children: ReactNode }) {
  const t = useT();
  return typeof children === "string" ? t(children) : children;
}
