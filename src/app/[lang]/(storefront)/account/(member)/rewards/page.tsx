import { TIME_ZONE } from "@/config/locale";
import type { Metadata } from "next";
import { JoinRewardsButton } from "@/components/account/JoinRewardsButton";
import { RewardsSummary } from "@/components/account/RewardsSummary";
import { getAccountUser } from "@/lib/account/account-service";
import { listLoyaltyLedger } from "@/lib/admin/people-service";
import { getSession } from "@/lib/auth/session";
import { getStoreSettings } from "@/lib/data/admin-records";
import { TIER_MULTIPLIERS, TIER_NAMES } from "@/lib/loyalty/tiers";
import { LOYALTY_TIERS } from "@/lib/validation/customer";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Rewards") };
}

const dateFormat: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  month: "short",
  day: "numeric",
  year: "numeric",
};

function describe(entry: { type: string; reason?: string | undefined }): string {
  if (entry.type === "earn") return `Earned${entry.reason ? ` on order ${entry.reason}` : ""}`;
  if (entry.type === "redeem") return `Spent${entry.reason ? ` on order ${entry.reason}` : ""}`;
  return entry.reason ?? "Adjustment";
}

/** Tier, points, progress, history and how the programme works. */
export default async function Page() {
  const t = await getT();
  const session = await getSession();
  if (!session) return null;
  const [user, settings] = await Promise.all([getAccountUser(session.uid), getStoreSettings()]);
  const ledger = user?.loyalty ? await listLoyaltyLedger(session.uid) : [];
  const { pointsPerCurrencyUnit, tierThresholds, birthdayRewardPoints } = settings.loyalty;

  return (
    <div className="flex flex-col gap-10">
      <h1 className="font-display text-4xl">{t("Rewards")}</h1>
      <RewardsSummary
        loyalty={user?.loyalty}
        thresholds={tierThresholds}
        {...(session.role === "customer" ? { join: <JoinRewardsButton /> } : {})}
      />

      {user?.loyalty && (
        <section aria-labelledby="history" className="flex flex-col gap-4">
          <h2 id="history" className="text-label">
            {t("Points history")}
          </h2>
          {ledger.length === 0 ? (
            <p className="text-ink-soft">
              {t("Points appear here once your first order is delivered.")}
            </p>
          ) : (
            <div
              className="overflow-x-auto"
              role="region"
              aria-label={t("Points history")}
              tabIndex={0}
            >
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pe-4 font-medium">
                      {t("Date")}
                    </th>
                    <th scope="col" className="py-2 pe-4 font-medium">
                      {t("Details")}
                    </th>
                    <th scope="col" className="py-2 pe-4 text-end font-medium">
                      {t("Points")}
                    </th>
                    <th scope="col" className="py-2 text-end font-medium">
                      {t("Balance")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((e) => (
                    <tr key={e.id} className="border-b border-line">
                      <td className="py-3 pe-4">{t.date(e.at, dateFormat)}</td>
                      <td className="py-3 pe-4">{describe(e)}</td>
                      <td className="py-3 pe-4 text-end tabular-nums">
                        {e.points > 0 ? `+${e.points}` : e.points}
                      </td>
                      <td className="py-3 text-end tabular-nums">{e.balance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="how" className="flex flex-col gap-4">
        <h2 id="how" className="text-label">
          {t("How rewards work")}
        </h2>
        <ul className="flex max-w-prose list-disc flex-col gap-2 ps-5 text-ink-soft">
          <li>
            {t.plural(
              pointsPerCurrencyUnit,
              "Earn {count} point for every EGP 1 you spend, credited when your order is delivered.",
              "Earn {count} points for every EGP 1 you spend, credited when your order is delivered.",
            )}
          </li>
          <li>{t("Spend points at checkout in EGP 50 steps: 500 points take EGP 50 off.")}</li>
          <li>
            {t("Spend {enthusiast} in a year to reach", {
              enthusiast: t.money(tierThresholds.enthusiast),
            })}{" "}
            {t(TIER_NAMES.enthusiast)}
            {t(", or {icon} for", { icon: t.money(tierThresholds.icon) })} {t(TIER_NAMES.icon)}
            {t(". Higher tiers earn faster:")}{" "}
            {LOYALTY_TIERS.map((tier) => `${t(TIER_NAMES[tier])} ×${TIER_MULTIPLIERS[tier]}`).join(
              t(", "),
            )}
            .
          </li>
          <li>
            {t("{birthdayRewardPoints} bonus points on your birthday.", {
              birthdayRewardPoints: birthdayRewardPoints,
            })}
          </li>
        </ul>
      </section>
    </div>
  );
}
