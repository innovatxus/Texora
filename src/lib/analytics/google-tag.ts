import { clientEnv } from "@/lib/env/client";
import type { ThirdParty } from "@/lib/storage/registry";

/** The Google Tag Manager container, or null when none is configured (nothing Google loads). */
export const GOOGLE_TAG_ID: string | null = clientEnv.NEXT_PUBLIC_GTM_ID ?? null;

/** Third-party scripts that are configured, so their cookies are listed for visitors. */
export const CONNECTED_THIRD_PARTIES: readonly ThirdParty[] = GOOGLE_TAG_ID ? ["googleTag"] : [];
