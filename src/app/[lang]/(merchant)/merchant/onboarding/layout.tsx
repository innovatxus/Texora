import { Stepper } from "@/components/merchant/onboarding/Stepper";
import { getMerchantContext } from "@/lib/merchant/context";
import { getT } from "@/i18n/server";

/** Shop setup: the five-step stepper above each step (journey §6). */
export default async function OnboardingLayout({
  children,
}: LayoutProps<"/[lang]/merchant/onboarding">) {
  const t = await getT();
  const { shop } = await getMerchantContext();
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-4xl">{t("Set up your shop")}</h1>
        {/* Branding isn't done until there's a logo: it's required to submit. */}
        <Stepper
          completed={(shop?.completedSteps ?? []).filter((s) => s !== "branding" || shop?.logo)}
          hasShop={shop !== null}
        />
      </div>
      {children}
    </div>
  );
}
