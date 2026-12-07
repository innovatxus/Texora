import type { Metadata } from "next";
import { NotificationsForm } from "@/components/merchant/settings/SettingsForms";
import { getMerchantContext } from "@/lib/merchant/context";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Notifications") };
}

export default async function Page() {
  const t = await getT();
  const { merchant } = await getMerchantContext();
  return (
    <section aria-labelledby="notifications-heading" className="flex flex-col gap-4">
      <h2 id="notifications-heading" className="text-label">
        {t("Email notifications")}
      </h2>
      <p className="max-w-lg text-sm text-ink-soft">
        {t("We send these to")} {merchant.email}.
      </p>
      <NotificationsForm defaults={merchant.notifications} />
    </section>
  );
}
