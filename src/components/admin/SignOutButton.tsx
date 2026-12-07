"use client";

import { useTransition } from "react";
import { signOut } from "@/lib/auth/actions";
import { useRouter, useT } from "@/i18n/client";

/** Ends the staff session and returns to the storefront. */
export function SignOutButton() {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOut({});
          router.replace("/");
          router.refresh();
        })
      }
      className="text-sm underline underline-offset-4 disabled:opacity-60"
    >
      {pending ? t("Signing out…") : t("Sign out")}
    </button>
  );
}
