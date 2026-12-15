"use client";

import { cn } from "@/lib/utils/cn";
import { Link as NextLink, usePathname, useT } from "@/i18n/client";

/** Settings pages, grouped: what shoppers see of the shop, then the person's own account. */
export const SETTINGS_GROUPS = [
  {
    label: "Your shop",
    items: [{ href: "/merchant/settings/links", label: "Website & social" }],
  },
  {
    label: "Your account",
    items: [
      { href: "/merchant/settings/account", label: "Account" },
      { href: "/merchant/settings/security", label: "Security" },
      { href: "/merchant/settings/notifications", label: "Notifications" },
    ],
  },
] as const;

/**
 * The settings menu: a list in groups beside the page on larger screens, a
 * row of tabs that scrolls sideways on phones. The current page is marked.
 */
export function SettingsNav() {
  const t = useT();
  const pathname = usePathname() ?? "";
  return (
    <nav aria-label={t("Settings")} className="text-sm">
      <div className="-mx-4 flex gap-6 overflow-x-auto border-b border-line px-4 md:mx-0 md:flex-col md:gap-6 md:overflow-visible md:border-0 md:px-0">
        {SETTINGS_GROUPS.map((group) => (
          <div
            key={group.label}
            className="flex shrink-0 items-center gap-6 md:flex-col md:items-stretch md:gap-1"
          >
            <p className="sr-only text-label text-ink-subtle md:not-sr-only md:px-3 md:pb-1">
              {t(group.label)}
            </p>
            <ul className="flex gap-6 md:flex-col md:gap-0">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.endsWith(item.href);
                return (
                  <li key={item.href}>
                    <NextLink
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center border-b-2 whitespace-nowrap md:border-b-0 md:px-3",
                        active
                          ? "border-ink font-medium md:bg-surface-muted"
                          : "border-transparent text-ink-soft hover:text-ink md:hover:bg-surface-muted",
                      )}
                    >
                      {t(item.label)}
                    </NextLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
