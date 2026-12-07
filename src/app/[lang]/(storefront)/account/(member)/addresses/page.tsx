import type { Metadata } from "next";
import { AddressBook } from "@/components/account/AddressBook";
import { listAddresses } from "@/lib/account/account-service";
import { getSession } from "@/lib/auth/session";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Addresses") };
}

/** Saved addresses, offered at checkout. */
export default async function Page() {
  const t = await getT();
  const session = await getSession();
  if (!session) return null;
  const addresses = await listAddresses(session.uid);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl">{t("Addresses")}</h1>
      <p className="max-w-prose text-ink-soft">
        {t("Your default shipping address is filled in for you at checkout.")}
      </p>
      <AddressBook addresses={addresses} />
    </div>
  );
}
