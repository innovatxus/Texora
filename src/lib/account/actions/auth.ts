"use server";

import { z } from "zod";
import { ActionError, runAction } from "@/lib/actions/run-action";
import { safeNextPath } from "@/lib/auth/access";
import { isStaffRole, type Role } from "@/lib/auth/rbac";
import { createSession, sessionFromClaims } from "@/lib/auth/session";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { clientIp } from "@/lib/security/rate-limit";
import {
  customerForgotPasswordSchema,
  customerRegisterSchema,
  customerResetPasswordSchema,
  customerSignInSchema,
} from "@/lib/validation/account";
import {
  joinRewards,
  registerCustomer,
  requestCustomerPasswordReset,
  resetCustomerPassword,
  signInCustomer,
} from "../auth-service";

/** Staff land in the back office, merchants in their portal, shoppers in their account. */
function landingFor(role: Role, next: string | undefined): string {
  const fallback = isStaffRole(role) ? "/admin" : role === "vendor" ? "/merchant" : "/account";
  return safeNextPath(next, fallback);
}

/** Creates a customer account and signs it in on this device. */
export async function registerCustomerAction(input: unknown) {
  return runAction(input, {
    schema: customerRegisterSchema,
    access: { public: true },
    handler: async ({ next, ...details }) => {
      const { idToken } = await registerCustomer(details, await clientIp());
      const session = await createSession(idToken);
      return { redirectTo: landingFor(session.role, next) };
    },
  });
}

/** The role in a verified sign-in token, read before any cookie is set. */
async function roleOf(idToken: string): Promise<Role> {
  const claims = await getFirebaseAdmin().auth.verifyIdToken(idToken);
  return sessionFromClaims(claims).role;
}

/** Where each kind of account signs in instead, when it uses the wrong page. */
const WRONG_SIGN_IN = {
  staff: "This is a Texora team account. Sign in from the back office sign-in instead.",
  vendor: "This is a merchant account. Sign in from the merchant sign-in instead.",
} as const;

/**
 * The shop's sign-in, for shoppers only. Team and merchant accounts are
 * refused here (no session is set) and pointed to their own sign-in.
 */
export async function signInCustomerAction(input: unknown) {
  return runAction(input, {
    schema: customerSignInSchema,
    access: { public: true },
    handler: async ({ email, password, next }) => {
      const { idToken } = await signInCustomer(email, password, await clientIp());
      const role = await roleOf(idToken);
      if (isStaffRole(role)) throw new ActionError("forbidden", WRONG_SIGN_IN.staff);
      if (role === "vendor") throw new ActionError("forbidden", WRONG_SIGN_IN.vendor);
      const session = await createSession(idToken);
      return { role: session.role, redirectTo: landingFor(session.role, next) };
    },
  });
}

/**
 * The back office sign-in: the same checks as every sign-in (rate limits,
 * lockout), but only team accounts get a session. The role is read from the
 * verified sign-in token before any cookie is set, so a shopper's account
 * never receives a back office session.
 */
export async function signInStaffAction(input: unknown) {
  return runAction(input, {
    schema: customerSignInSchema,
    access: { public: true },
    handler: async ({ email, password, next }) => {
      const { idToken } = await signInCustomer(email, password, await clientIp());
      const role = await roleOf(idToken);
      if (!isStaffRole(role)) {
        throw new ActionError(
          "forbidden",
          role === "vendor"
            ? "This sign-in is for the Texora team. Merchants sign in from the merchant sign-in."
            : "This sign-in is for the Texora team. Shoppers sign in from the shop's Sign in page.",
        );
      }
      await createSession(idToken);
      // Back office pages only: a `next` elsewhere falls back to the dashboard.
      const target = safeNextPath(next, "/admin");
      return {
        redirectTo: target === "/admin" || target.startsWith("/admin/") ? target : "/admin",
      };
    },
  });
}

/** Always answers the same way, so it never reveals whether an account exists. */
export async function requestPasswordResetAction(input: unknown) {
  return runAction(input, {
    schema: customerForgotPasswordSchema,
    access: { public: true },
    handler: async ({ email }) => {
      await requestCustomerPasswordReset(email, await clientIp());
      return { email };
    },
  });
}

export async function resetPasswordAction(input: unknown) {
  return runAction(input, {
    schema: customerResetPasswordSchema,
    access: { public: true },
    handler: async ({ oobCode, password }) => {
      const role = await resetCustomerPassword(oobCode, password);
      // Each account goes back to its own sign-in.
      return {
        redirectTo: isStaffRole(role)
          ? "/admin/sign-in?reset=1"
          : role === "vendor"
            ? "/merchant/sign-in?reset=1"
            : "/auth/signin?reset=1",
      };
    },
  });
}

/** Joins rewards from the account; this session picks up the new role. */
export async function joinRewardsAction(input: unknown) {
  return runAction(input, {
    schema: z.object({}),
    access: { permission: "account.manage" },
    handler: async (_input, { session }) => {
      if (!session) throw new ActionError("unauthenticated", "Sign in to join rewards.");
      await createSession(await joinRewards(session.uid));
      return { joined: true };
    },
  });
}
