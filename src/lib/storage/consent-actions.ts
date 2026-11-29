"use server";

import { z } from "zod";
import { runAction } from "@/lib/actions/run-action";
import { getSession } from "@/lib/auth/session";
import { deleteHistoryOnWithdrawal } from "@/lib/history/owner";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { CONSENT_ID_PATTERN, CONSENT_VERSION } from "./consent-record";
import { recordConsentDecision } from "./consent-log";
import { deleteServerCookie } from "./cookies.server";
import { COOKIES, type CookieId } from "./registry";

const recordSchema = z.object({
  consentId: z.string().regex(CONSENT_ID_PATTERN),
  version: z.literal(CONSENT_VERSION),
  functional: z.boolean(),
  personalization: z.boolean(),
  analytics: z.boolean(),
  marketing: z.boolean(),
  gpc: z.boolean(),
  source: z.enum(["banner", "preferences"]),
});

/**
 * Removes server-only cookies of any category now off (and, when
 * personalisation is off, the browsing history kept for it) and, for signed-in
 * shoppers, records the decision in the consent log against their account.
 * Guests' choices live in their consent cookie only: logging them would mean
 * an unauthenticated write per visitor, and a per-IP limit would throttle
 * everyone behind a shared mobile-network address.
 */
export async function recordConsentAction(input: unknown) {
  return runAction(input, {
    schema: recordSchema,
    access: { public: true },
    handler: async ({ consentId, version, gpc, source, ...choices }) => {
      const session = await getSession().catch(() => null);
      // History kept for personalisation goes with it (while the visitor id
      // cookie still says whose it is).
      if (!choices.personalization) await deleteHistoryOnWithdrawal(session);
      for (const id of Object.keys(COOKIES) as CookieId[]) {
        const entry = COOKIES[id];
        if (entry.category !== "necessary" && !choices[entry.category]) {
          await deleteServerCookie(id);
        }
      }
      if (!session) return { recorded: false };
      await enforceRateLimit("consent", session.uid);
      await recordConsentDecision({
        consentId,
        uid: session.uid,
        choices,
        version,
        gpc,
        source,
      });
      return { recorded: true };
    },
  });
}
