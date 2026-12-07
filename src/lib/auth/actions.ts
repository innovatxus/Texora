"use server";

import { z } from "zod";
import { runAction } from "@/lib/actions/run-action";
import { destroySession } from "./session";

const signOutSchema = z.object({ everywhere: z.boolean().optional() });

/** Ends the session on this device, or on every device when asked. */
export async function signOut(input: unknown) {
  return runAction(input, {
    schema: signOutSchema,
    access: { public: true },
    handler: async ({ everywhere }) => {
      await destroySession({ everywhere: everywhere ?? false });
      return { redirectTo: "/" };
    },
  });
}
