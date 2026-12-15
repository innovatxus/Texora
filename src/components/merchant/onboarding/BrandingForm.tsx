"use client";

import Image from "next/image";
import { skipOptimizer } from "@/lib/media/optimizer";
import { useEffect, useState, type FormEvent } from "react";
import { StoreIcon } from "@/components/icons";
import { FormMessage } from "@/components/merchant/forms/ErrorSummary";
import { savedAt, StepFooter, type FormMode } from "@/components/merchant/forms/StepFooter";
import { Uploader } from "@/components/merchant/media/Uploader";
import { UploadQueue } from "@/components/merchant/media/UploadQueue";
import { MERCHANT_LIMITS } from "@/config/merchant";
import { saveShopBrandingAction } from "@/lib/merchant/actions/shop";
import type { MerchantImage } from "@/lib/validation/merchant";
import { onUploadDone } from "@/stores/uploads";
import { useRouter, useT } from "@/i18n/client";

interface Props {
  mode: FormMode;
  shopId: string;
  shopName: string;
  logo?: MerchantImage | undefined;
}

/** The current logo in a small square, or an empty square until there is one. */
function LogoPreview({ logo }: { logo: MerchantImage | undefined }) {
  const t = useT();
  return (
    <figure className="shrink-0">
      {logo ? (
        <Image
          src={logo.url}
          unoptimized={skipOptimizer(logo.url)}
          alt=""
          width={80}
          height={80}
          className="size-20 border border-line bg-surface object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex size-20 items-center justify-center border border-dashed border-ink-subtle bg-surface-muted text-ink-subtle"
        >
          <StoreIcon className="size-6" />
        </div>
      )}
      <figcaption className="sr-only">{logo ? t("Your logo") : t("No logo yet")}</figcaption>
    </figure>
  );
}

/**
 * Onboarding step 2 / Shop › Branding: the logo (square crop). The shop page
 * banner is Texora green with the logo and shop name, so there's no banner to
 * upload. Uploads run in the background; the new logo is kept once its
 * processing finishes.
 */
export function BrandingForm({ mode, shopId, shopName, logo }: Props) {
  const t = useT();
  const router = useRouter();
  const [logoImage, setLogoImage] = useState(logo);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedTime, setSavedTime] = useState<string | null>(null);

  const logoKey = `logo:${shopId}`;

  useEffect(
    () =>
      onUploadDone(logoKey, (item) => {
        if (item.result?.kind === "image") setLogoImage(item.result.image);
      }),
    [logoKey],
  );

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await saveShopBrandingAction({
      shopId,
      ...(logoImage && logoImage.mediaId !== logo?.mediaId
        ? { logoMediaId: logoImage.mediaId }
        : {}),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    if (mode === "onboarding") {
      router.push("/merchant/onboarding/contact");
      return;
    }
    setSavedTime(savedAt(new Date()));
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-10">
      <section aria-labelledby="logo-title" className="flex max-w-lg flex-col gap-3">
        <h2 id="logo-title" className="font-display text-2xl">
          {t("Logo")}
        </h2>
        <Uploader
          kind="logo"
          shopId={shopId}
          ownerKey={logoKey}
          cropTitle="Crop your logo"
          alt={t("{shopName} logo", { shopName: shopName })}
          instructions={t(
            "Square, at least {width}×{height} px, PNG, JPG, WebP or SVG, up to 5 MB.",
            { width: MERCHANT_LIMITS.logo.minWidth, height: MERCHANT_LIMITS.logo.minHeight },
          )}
          compact={{
            preview: <LogoPreview logo={logoImage} />,
            choose: logoImage ? t("Change logo") : t("Choose a logo"),
          }}
        />
        <UploadQueue ownerKey={logoKey} />
      </section>

      {error && <FormMessage>{error}</FormMessage>}
      <StepFooter
        mode={mode}
        backHref="/merchant/onboarding/basics"
        pending={pending}
        savedTime={savedTime}
      />
    </form>
  );
}
