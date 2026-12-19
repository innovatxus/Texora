import type { Metadata } from "next";
import { AccountForm } from "@/components/merchant/settings/SettingsForms";
import { MERCHANT_LIMITS } from "@/config/merchant";
import { getMerchantContext } from "@/lib/merchant/context";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Account settings") };
}

export default async function Page() {
  const t = await getT();
  const { merchant } = await getMerchantContext();
  const days = MERCHANT_LIMITS.username.changeEveryDays;
  const next = merchant.usernameChangedAt
    ? new Date(merchant.usernameChangedAt.getTime() + days * 86_400_000)
    : null;
  const usernameNote =
    next && next > new Date()
      ? `You can change your username again on ${t.date(next)}.`
      : undefined;
  return (
    <section aria-labelledby="account-heading" className="flex flex-col gap-4">
      <h2 id="account-heading" className="text-label">
        {t("Account")}
      </h2>
      <AccountForm
        defaults={{
          firstName: merchant.firstName ?? "",
          displayName: merchant.displayName,
          email: merchant.email,
          username: merchant.username,
        }}
        usernameNote={usernameNote}
      />
    </section>
  );
}
