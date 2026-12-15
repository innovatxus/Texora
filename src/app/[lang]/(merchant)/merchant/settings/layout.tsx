import { SettingsNav } from "@/components/merchant/settings/SettingsNav";
import { getT } from "@/i18n/server";

/**
 * Settings (journey §13): the shop's website and social accounts, then the
 * person's own account, security and notifications, with a grouped menu.
 */
export default async function SettingsLayout({
  children,
}: LayoutProps<"/[lang]/merchant/settings">) {
  const t = await getT();
  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <h1 className="font-display text-4xl">{t("Settings")}</h1>
      <div className="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-12">
        <SettingsNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
