"use client";

import type { AdminNavGroup } from "@/config/admin-nav";
import { cn } from "@/lib/utils/cn";
import { Link as NextLink, usePathname, useT } from "@/i18n/client";

/** Sidebar links, already filtered to what the signed-in role can open. */
export function AdminNav({ groups }: { groups: readonly AdminNavGroup[] }) {
  const t = useT();
  const pathname = usePathname();
  const active = (href: string) =>
    href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <nav aria-label={t("Back office")} className="flex flex-col gap-6 text-sm">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="px-3 text-xs text-ink-subtle">{t(group.title)}</p>
          <ul className="mt-1 flex flex-col">
            {group.items.map((item) => (
              <li key={item.href}>
                <NextLink
                  href={item.href}
                  aria-current={active(item.href) ? "page" : undefined}
                  className={cn(
                    "block px-3 py-1.5 hover:bg-surface-muted",
                    active(item.href) && "bg-surface-muted font-medium",
                  )}
                >
                  {t(item.label)}
                </NextLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Static version for the Suspense fallback and the server render. */
export function AdminNavFallback({ groups }: { groups: readonly AdminNavGroup[] }) {
  const t = useT();
  return (
    <nav aria-label={t("Back office")} className="flex flex-col gap-6 text-sm">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="px-3 text-xs text-ink-subtle">{t(group.title)}</p>
          <ul className="mt-1 flex flex-col">
            {group.items.map((item) => (
              <li key={item.href}>
                <NextLink href={item.href} className="block px-3 py-1.5 hover:bg-surface-muted">
                  {t(item.label)}
                </NextLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
