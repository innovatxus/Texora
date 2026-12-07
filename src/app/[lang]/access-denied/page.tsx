import type { Metadata } from "next";
import { forbidden } from "next/navigation";
import { getT } from "@/i18n/server";

/** Title only: Next.js marks 403 responses noindex itself. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Access denied") };
}

/**
 * Target of the proxy's rewrite for signed-in users without permission.
 * forbidden() renders forbidden.tsx with a real 403 status; a rewrite's own
 * status isn't kept once the target page renders.
 */
export default function AccessDeniedPage() {
  forbidden();
}
