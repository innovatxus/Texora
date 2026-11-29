"use client";

import Script, { type ScriptProps } from "next/script";
import { useConsent } from "@/lib/storage/hooks";
import type { OptionalCategory } from "@/lib/storage/registry";

export type ConsentScriptProps = Omit<ScriptProps, "strategy"> & {
  /** The script loads once any of these categories is allowed. */
  category: OptionalCategory | readonly OptionalCategory[];
  /** beforeInteractive is not offered: it would load before anyone could consent. */
  strategy?: "afterInteractive" | "lazyOnload";
};

/**
 * The only way to add an analytics or marketing script. Renders nothing (so
 * the browser makes no request) until the visitor has allowed its category;
 * afterwards it is a normal `next/script`.
 */
export function ConsentScript({ category, ...script }: ConsentScriptProps) {
  const { ready, granted } = useConsent();
  const categories: readonly OptionalCategory[] =
    typeof category === "string" ? [category] : category;
  if (!ready || !categories.some(granted)) return null;
  return <Script {...script} />;
}
