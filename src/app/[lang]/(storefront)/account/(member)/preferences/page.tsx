import type { Metadata } from "next";
import {
  CommunicationForm,
  DetailsForm,
  SizePreferencesForm,
} from "@/components/account/PreferencesForms";
import { HistorySettings } from "@/components/account/HistorySettings";
import { getAccountUser } from "@/lib/account/account-service";
import { getSession } from "@/lib/auth/session";
import { getHistory, toClientHistory } from "@/lib/history/service";
import { getT, getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Sizes & preferences") };
}

/** Details, saved sizes (pre-selected on product pages), communication choices and history. */
export default async function Page() {
  const t = await getT();
  const session = await getSession();
  if (!session) return null;
  const [user, history] = await Promise.all([
    getAccountUser(session.uid),
    getHistory({ kind: "account", uid: session.uid }).then(async (h) =>
      toClientHistory(h, await getLocale()),
    ),
  ]);
  if (!user) return null;

  return (
    <div className="flex flex-col gap-12">
      <h1 className="font-display text-4xl">{t("Sizes & preferences")}</h1>
      <section aria-labelledby="details" className="flex flex-col gap-4">
        <h2 id="details" className="text-label">
          {t("Your details")}
        </h2>
        <DetailsForm
          firstName={user.firstName}
          lastName={user.lastName}
          phone={user.phone ?? ""}
          email={user.email}
        />
      </section>
      <section aria-labelledby="sizes" className="flex flex-col gap-4">
        <h2 id="sizes" className="text-label">
          {t("Fit and sizes")}
        </h2>
        <SizePreferencesForm
          fitFamily={user.preferences.fitFamily ?? null}
          savedSizes={user.savedSizes}
        />
      </section>
      <section aria-labelledby="communication" className="flex flex-col gap-4">
        <h2 id="communication" className="text-label">
          {t("Communication")}
        </h2>
        <CommunicationForm
          marketingEmail={user.preferences.marketingEmail}
          marketingSms={user.preferences.marketingSms}
        />
      </section>
      <section aria-labelledby="data-history" className="flex flex-col gap-4">
        <h2 id="data-history" className="text-label">
          {t("Your data & history")}
        </h2>
        <HistorySettings history={history} />
      </section>
    </div>
  );
}
