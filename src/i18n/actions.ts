"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { runAction } from "@/lib/actions/run-action";
import { cookieOptions } from "@/lib/storage/cookies.server";
import { COOKIES } from "@/lib/storage/registry";
import { LOCALES } from "./config";
import { getSession } from "@/lib/auth/session";
import { rememberMerchantLocale } from "@/lib/merchant/account-service";

const schema = z.object({ locale: z.enum(LOCALES) });

/** Remembers the language chosen with the switcher, for every later visit. */
export async function setLanguageAction(input: unknown) {
  return runAction(input, {
    schema,
    access: { public: true },
    handler: async ({ locale }) => {
      (await cookies()).set(COOKIES.language.name, locale, cookieOptions("language"));
      // A signed-in merchant's emails follow the language they switch to.
      const session = await getSession();
      if (session?.vendorId) await rememberMerchantLocale(session.vendorId, locale);
      return { locale };
    },
  });
}
