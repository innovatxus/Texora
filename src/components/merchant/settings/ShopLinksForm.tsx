"use client";

import { useState, type FormEvent } from "react";
import { ErrorSummary, FormMessage } from "@/components/merchant/forms/ErrorSummary";
import { COUNTRIES, splitPhone } from "@/components/merchant/onboarding/ContactForm";
import { Button, Input, Select } from "@/components/primitives";
import { saveShopLinksAction } from "@/lib/merchant/actions/shop";
import type { Shop } from "@/lib/validation/merchant";
import { useRouter, useT } from "@/i18n/client";

const IDS: Record<string, string> = {
  website: "links-website",
  "social.instagram": "links-instagram",
  "social.tiktok": "links-tiktok",
  "social.facebook": "links-facebook",
  "social.whatsapp": "links-whatsapp",
};

/** Settings › Website & social: the shop's website and its social accounts, all optional. */
export function ShopLinksForm({ shop }: { shop: Pick<Shop, "id" | "contact" | "social"> }) {
  const t = useT();
  const router = useRouter();
  const whatsapp = splitPhone(shop.social.whatsapp);
  const [values, setValues] = useState({
    website: shop.contact.website ?? "",
    instagram: shop.social.instagram ?? "",
    tiktok: shop.social.tiktok ?? "",
    facebook: shop.social.facebook ?? "",
    country: whatsapp.country,
    national: whatsapp.national,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  const set = (key: keyof typeof values, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setStatus(null);
    const national = values.national.replace(/\D/g, "").replace(/^0+/, "");
    const result = await saveShopLinksAction({
      shopId: shop.id,
      website: values.website.trim(),
      social: {
        instagram: values.instagram.trim(),
        tiktok: values.tiktok.trim(),
        facebook: values.facebook.trim(),
        whatsapp: national ? `+${values.country}${national}` : "",
      },
    });
    setPending(false);
    if (!result.ok) {
      const next: Record<string, string> = {};
      for (const [key, messages] of Object.entries(result.error.fieldErrors ?? {})) {
        if (messages?.[0]) next[key] = messages[0];
      }
      setErrors(next);
      if (Object.keys(next).length === 0) setStatus({ tone: "error", text: result.error.message });
      return;
    }
    setErrors({});
    setStatus({ tone: "success", text: t("Saved.") });
    router.refresh();
  };

  const summary = Object.entries(errors).map(([key, message]) => ({
    fieldId: IDS[key] ?? IDS.website ?? "links-website",
    message,
  }));

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-lg flex-col gap-10">
      <ErrorSummary errors={summary} />

      <fieldset className="flex flex-col gap-6">
        <legend className="mb-1 font-display text-2xl">{t("Website")}</legend>
        <Input
          id={IDS.website}
          label={t("Website (optional)")}
          type="url"
          inputMode="url"
          autoComplete="url"
          placeholder={t("https://")}
          value={values.website}
          onChange={(e) => set("website", e.target.value)}
          error={errors.website}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-6">
        <legend className="mb-1 font-display text-2xl">{t("Social media")}</legend>
        <p className="-mt-3 text-sm text-ink-soft">
          {t("All optional. Enter your username without the @.")}
        </p>
        <Input
          id={IDS["social.instagram"]}
          label={t("Instagram")}
          autoCapitalize="none"
          spellCheck={false}
          placeholder="yourshop"
          hint={t("As in instagram.com/yourshop")}
          value={values.instagram}
          onChange={(e) => set("instagram", e.target.value)}
          error={errors["social.instagram"]}
        />
        <Input
          id={IDS["social.tiktok"]}
          label={t("TikTok")}
          autoCapitalize="none"
          spellCheck={false}
          placeholder="yourshop"
          hint={t("As in tiktok.com/@yourshop")}
          value={values.tiktok}
          onChange={(e) => set("tiktok", e.target.value)}
          error={errors["social.tiktok"]}
        />
        <Input
          id={IDS["social.facebook"]}
          label={t("Facebook")}
          autoCapitalize="none"
          spellCheck={false}
          placeholder="yourshop"
          hint={t("As in facebook.com/yourshop")}
          value={values.facebook}
          onChange={(e) => set("facebook", e.target.value)}
          error={errors["social.facebook"]}
        />
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <Select
            id="links-whatsapp-country"
            label={t("Country code")}
            options={COUNTRIES}
            value={values.country}
            onChange={(e) => set("country", e.target.value)}
          />
          <Input
            id={IDS["social.whatsapp"]}
            label={t("WhatsApp number")}
            type="tel"
            autoComplete="tel-national"
            placeholder="010 1234 5678"
            value={values.national}
            onChange={(e) => set("national", e.target.value)}
            error={errors["social.whatsapp"]}
          />
        </div>
      </fieldset>

      {status && <FormMessage tone={status.tone}>{status.text}</FormMessage>}
      <Button type="submit" className="self-start" loading={pending}>
        {t("Save changes")}
      </Button>
    </form>
  );
}
