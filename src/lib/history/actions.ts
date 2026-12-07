"use server";

import { z } from "zod";
import { getRequestLocale } from "@/i18n/request";
import { runAction } from "@/lib/actions/run-action";
import { getSession } from "@/lib/auth/session";
import { clientIp, consumeRateLimit } from "@/lib/security/rate-limit";
import { isGranted } from "@/lib/storage/consent-record";
import { readServerConsent } from "@/lib/storage/cookies.server";
import {
  HISTORY_TOTAL_LIMIT,
  HISTORY_TYPES,
  historyEntrySchema,
  historyEventSchema,
} from "./entries";
import { historyOwners, signedIn, visitorId } from "./owner";
import {
  clearHistory,
  getHistory,
  historyExists,
  mergeIntoAccount,
  recordHistory,
  removeHistoryEntry,
  toClientHistory,
  type HistoryOwner,
} from "./service";

const personalisationAllowed = async () => isGranted(await readServerConsent(), "personalization");

/**
 * Records a product view, search or category visit: against the account when
 * signed in, otherwise against the visitor id. Does nothing without
 * personalisation consent (checked here too, not only in the browser).
 */
export async function recordHistoryAction(input: unknown) {
  return runAction(input, {
    schema: historyEventSchema,
    access: { public: true },
    handler: async (event) => {
      if (!(await personalisationAllowed())) return { recorded: false };
      const session = await getSession().catch(() => null);
      let owner: HistoryOwner;
      if (signedIn(session)) {
        owner = { kind: "account", uid: session.uid };
      } else {
        const vid = await visitorId();
        if (!vid) return { recorded: false };
        owner = { kind: "visitor", vid };
        // Starting a new history is limited per address; the browser copy
        // still works when the limit is reached.
        if (!(await historyExists(owner))) {
          const limit = await consumeRateLimit("visitorHistory", await clientIp());
          if (!limit.allowed) return { recorded: false };
        }
      }
      await recordHistory(owner, event);
      return { recorded: true };
    },
  });
}

/**
 * The first sign-in on this browser: its history (and its visitor id's)
 * joins the account's. Returns the account's history for the browser to show
 * instead of its own copy; null without personalisation consent.
 */
export async function mergeHistoryAction(input: unknown) {
  return runAction(input, {
    schema: z.object({ entries: z.array(historyEntrySchema).max(HISTORY_TOTAL_LIMIT) }),
    access: { authenticated: true },
    handler: async ({ entries }, { session }) => {
      if (!signedIn(session) || !(await personalisationAllowed())) return null;
      const merged = await mergeIntoAccount(session.uid, await visitorId(), entries);
      return toClientHistory(merged, await getRequestLocale());
    },
  });
}

/** The signed-in shopper's history, for this browser to show; null without consent. */
export async function getHistoryAction(input: unknown) {
  return runAction(input, {
    schema: z.object({}),
    access: { authenticated: true },
    handler: async (_input, { session }) => {
      if (!signedIn(session) || !(await personalisationAllowed())) return null;
      return toClientHistory(
        await getHistory({ kind: "account", uid: session.uid }),
        await getRequestLocale(),
      );
    },
  });
}

/** Deletes one type of history, or all of it, from the account and the visitor id. */
export async function clearHistoryAction(input: unknown) {
  return runAction(input, {
    schema: z.object({ type: z.enum(HISTORY_TYPES).optional() }),
    access: { public: true },
    handler: async ({ type }) => {
      const owners = await historyOwners(await getSession().catch(() => null));
      await Promise.all(owners.map((owner) => clearHistory(owner, type)));
      return { cleared: true };
    },
  });
}

/** Deletes a single entry, such as one recent search, from the account and the visitor id. */
export async function removeHistoryEntryAction(input: unknown) {
  return runAction(input, {
    schema: historyEntrySchema.pick({ type: true, refId: true }),
    access: { public: true },
    handler: async (item) => {
      const owners = await historyOwners(await getSession().catch(() => null));
      await Promise.all(owners.map((owner) => removeHistoryEntry(owner, item)));
      return { removed: true };
    },
  });
}
