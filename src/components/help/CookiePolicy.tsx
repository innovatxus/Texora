import { CookieSettingsButton } from "@/components/navigation/FooterControls";
import { Badge, Link, linkVariants } from "@/components/primitives";
import { brand } from "@/config/brand";
import { CONNECTED_THIRD_PARTIES } from "@/lib/analytics/google-tag";
import { HISTORY_MAX_AGE_DAYS } from "@/lib/history/entries";
import { CONSENT_LOG_RETENTION_DAYS } from "@/lib/storage/consent-log";
import { describeLifetime } from "@/lib/storage/lifetime";
import {
  CATEGORY_INFO,
  CONSENT_CATEGORIES,
  COOKIES,
  REGISTRY_UPDATED,
  entriesIn,
  type RegistryEntry,
} from "@/lib/storage/registry";
import { getT } from "@/i18n/server";

const DAY = 60 * 60 * 24;

function kindLabel(entry: RegistryEntry): string {
  if (entry.kind === "local") return "Browser storage, kept until it expires";
  if (entry.kind === "session") return "Browser storage, cleared when you close the tab";
  return "httpOnly" in entry && entry.httpOnly ? "Cookie, only readable by our server" : "Cookie";
}

/** The browser name; families (one key per order, per property) end in `*`. */
const displayName = (entry: RegistryEntry) =>
  "family" in entry && entry.family ? `${entry.name}*` : entry.name;

async function EntryTable({ entries }: { entries: RegistryEntry[] }) {
  const t = await getT();
  if (entries.length === 0) {
    return <p className="text-sm text-ink-soft">{t("Nothing in this category is in use.")}</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line">
      {entries.map((entry) => (
        <li key={`${entry.kind}:${entry.name}`} className="flex flex-col gap-2 py-4 text-sm">
          <code className="font-mono text-xs text-ink">{displayName(entry)}</code>
          <p className="text-ink-soft">{t(entry.purpose)}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-xs">
            <dt className="text-ink-subtle">{t("Type")}</dt>
            <dd>{t(kindLabel(entry))}</dd>
            <dt className="text-ink-subtle">{t("Set by")}</dt>
            <dd>{entry.provider}</dd>
            <dt className="text-ink-subtle">{t("Lasts")}</dt>
            <dd>{describeLifetime(entry.maxAgeSeconds, t)}</dd>
          </dl>
        </li>
      ))}
    </ul>
  );
}

/**
 * The cookie policy, generated from the storage registry: every cookie and
 * browser-storage key, grouped by consent category, with what it does, who
 * sets it and how long it lasts. Third-party cookies appear only while their
 * script is connected.
 */
export async function CookiePolicy() {
  const t = await getT();
  const updated = t.date(new Date(`${REGISTRY_UPDATED}T00:00:00Z`), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const reask = describeLifetime(COOKIES.consent.maxAgeSeconds, t);
  const google = CONNECTED_THIRD_PARTIES.includes("googleTag");

  return (
    <div className="mt-8 flex max-w-prose flex-col gap-12">
      <section aria-labelledby="cookies-about">
        <h2 id="cookies-about" className="font-display text-2xl">
          {t("About cookies")}
        </h2>
        <p className="mt-3 text-ink-soft">
          {t(
            "Cookies are small files a website saves in your browser. We also use your browser's own storage for some things, such as your bag. We treat both the same way, and list every one below.",
          )}
        </p>
        <p className="mt-3 text-ink-soft">
          {t(
            "Necessary cookies run the site, so they're always on. Everything else is off until you choose. Nothing is ticked for you, and rejecting is as easy as accepting.",
          )}
        </p>
      </section>

      <section aria-labelledby="cookies-choices">
        <h2 id="cookies-choices" className="font-display text-2xl">
          {t("Your choices")}
        </h2>
        <p className="mt-3 text-ink-soft">
          {t("You can change your choices at any time in")}{" "}
          <CookieSettingsButton className={linkVariants({ variant: "inline" })} />
          {t(
            ", also linked at the bottom of every page. When you turn a category off, we delete what it stored.",
          )}
        </p>
        <ul className="mt-3 flex list-disc flex-col gap-2 ps-5 text-ink-soft">
          <li>
            {t("We ask again after")} {reask}
            {t(", or sooner if we start using a new kind of cookie.")}
          </li>
          <li>
            {t(
              "If your browser sends a Global Privacy Control signal, marketing cookies stay off.",
            )}
          </li>
          <li>
            {t("Signed in? See and delete your browsing history in")}{" "}
            <Link href="/account/preferences">{t("Account preferences")}</Link>.
          </li>
          <li>
            {t(
              "You can also delete cookies and site data in your browser's settings. Necessary cookies will be set again when you next visit.",
            )}
          </li>
        </ul>
      </section>

      <section aria-labelledby="cookies-list">
        <h2 id="cookies-list" className="font-display text-2xl">
          {t("What we use")}
        </h2>
        <p className="mt-3 text-ink-soft">
          {t("A name ending in * stands for a set of similar names, for example one per order.")}
        </p>
        <div className="mt-6 flex flex-col gap-10">
          {CONSENT_CATEGORIES.map((category) => {
            const info = CATEGORY_INFO[category];
            return (
              <section key={category} aria-labelledby={`cookies-${category}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 id={`cookies-${category}`} className="text-lg font-medium">
                    {t(info.label)}
                  </h3>
                  <Badge tone="muted">
                    {category === "necessary" ? t("Always on") : t("Optional")}
                  </Badge>
                </div>
                <p className="mt-2 mb-4 text-ink-soft">{t(info.description)}</p>
                <EntryTable entries={entriesIn(category, CONNECTED_THIRD_PARTIES)} />
              </section>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="cookies-third-parties">
        <h2 id="cookies-third-parties" className="font-display text-2xl">
          {t("Other companies")}
        </h2>
        <p className="mt-3 text-ink-soft">
          {google
            ? t(
                "Google Tag Manager loads only after you allow analytics or marketing cookies. The cookies Google sets are listed above under those categories; their lifetimes are Google's own.",
              )
            : t("No other company sets cookies on our site.")}{" "}
          {t("We never sell your information.")}
        </p>
      </section>

      <section aria-labelledby="cookies-server">
        <h2 id="cookies-server" className="font-display text-2xl">
          {t("What we keep on our servers")}
        </h2>
        <ul className="mt-3 flex list-disc flex-col gap-2 ps-5 text-ink-soft">
          <li>
            {t(
              "A record of your cookie choices: a random id, what you chose and when. It never includes your IP address or your name. We keep it for",
            )}{" "}
            {describeLifetime(CONSENT_LOG_RETENTION_DAYS * DAY, t)} {t("as proof of consent.")}
          </li>
          <li>
            {t(
              "With personalisation on, the products you view, your searches and the categories you visit, for",
            )}{" "}
            {HISTORY_MAX_AGE_DAYS}{" "}
            {t(
              "days. If you're signed in, it's kept with your account. Turning personalisation off deletes it.",
            )}
          </li>
        </ul>
      </section>

      <section aria-labelledby="cookies-contact">
        <h2 id="cookies-contact" className="font-display text-2xl">
          {t("Questions")}
        </h2>
        <p className="mt-3 text-ink-soft">
          {t("Email us at")}{" "}
          <Link href={`mailto:${brand.support.email}`}>{brand.support.email}</Link>
          {t(". Our")} <Link href="/help/privacy">{t("privacy policy")}</Link>{" "}
          {t("explains how we look after your information.")}
        </p>
        <p className="mt-6 text-sm text-ink-subtle">
          {t("Last updated")} <time dateTime={REGISTRY_UPDATED}>{updated}</time>.
        </p>
      </section>
    </div>
  );
}
