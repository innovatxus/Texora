"use client";

import { useState } from "react";
import { Input, Spinner, Textarea } from "@/components/primitives";
import { MERCHANT_LIMITS } from "@/config/merchant";
import { translationSourceHash } from "@/lib/ai/product-translation";
import { translateProductAction } from "@/lib/merchant/actions/ai";
import { translationSource } from "@/lib/merchant/translation-source";
import type { DraftTranslation } from "@/lib/validation/merchant";
import { AI_BUTTON } from "./AiSuggest";
import type { SectionProps } from "./types";
import { useT } from "@/i18n/client";

const LIMITS = MERCHANT_LIMITS.product;

/**
 * "Arabic": the product's text for shoppers browsing in Arabic. The AI
 * writes it from the English when the merchant submits (or now, on request);
 * the merchant can check and edit every field. Once edited, the AI never
 * replaces it unless the merchant asks for a fresh translation.
 */
export function ArabicSection({ data, update, context }: SectionProps) {
  const t = useT();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ar = data.translations?.ar;
  const stale =
    ar && !ar.editedByMerchant && ar.sourceHash !== translationSourceHash(translationSource(data));

  const translate = async () => {
    setPending(true);
    setError(null);
    const result = await translateProductAction({ productId: context.productId, data });
    setPending(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    update({ translations: { ar: result.data.translation } });
  };

  /** Any edit makes the Arabic the merchant's own. */
  const edit = (patch: Partial<DraftTranslation>) =>
    update((current) => {
      const base = current.translations?.ar;
      if (!base) return {};
      return { translations: { ar: { ...base, ...patch, editedByMerchant: true } } };
    });

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-ink-soft">
        {t(
          "Shoppers who browse Texora in Arabic see this text. Texora's AI translates your English when you submit the product; check it here and change anything you like.",
        )}
      </p>

      <div aria-live="polite" className="flex flex-col gap-2 text-sm">
        {!ar && (
          <p>{t("Not translated yet. The AI writes it when you submit, or translate it now.")}</p>
        )}
        {ar?.editedByMerchant && (
          <p className="text-success">{t("Your own Arabic: the AI won't change it.")}</p>
        )}
        {ar && !ar.editedByMerchant && !stale && (
          <p className="text-success">{t("Translated by AI from your English.")}</p>
        )}
        {stale && (
          <p className="text-warning">
            {t(
              "Your English has changed since this was translated. The AI translates it again when you submit; until then Arabic shoppers see your English.",
            )}
          </p>
        )}
        {error && <p className="text-sale">{error}</p>}
      </div>

      <button
        type="button"
        onClick={() => void translate()}
        disabled={pending}
        aria-busy={pending || undefined}
        className={AI_BUTTON}
      >
        {pending ? <Spinner /> : <span aria-hidden="true">✦</span>}
        {pending
          ? t("Translating…")
          : ar?.editedByMerchant
            ? t("Replace with a new AI translation")
            : ar
              ? t("Translate again")
              : t("Translate to Arabic now")}
      </button>

      {ar && (
        <div lang="ar" dir="rtl" className="flex flex-col gap-6">
          <Input
            id="field-ar-name"
            label="اسم المنتج"
            maxLength={LIMITS.nameMax}
            value={ar.name}
            onChange={(e) => edit({ name: e.target.value })}
          />
          <Textarea
            id="field-ar-description"
            label="الوصف"
            rows={5}
            maxLength={LIMITS.descriptionMax}
            value={ar.description}
            onChange={(e) => edit({ description: e.target.value })}
          />
          {ar.highlights.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-medium">أهم المميزات</legend>
              {ar.highlights.map((h, i) => (
                <Input
                  key={i}
                  id={`field-ar-highlight-${i}`}
                  label={`ميزة ${i + 1}`}
                  hideLabel
                  maxLength={LIMITS.highlightMax}
                  value={h}
                  onChange={(e) =>
                    edit({
                      highlights: ar.highlights.map((x, j) => (j === i ? e.target.value : x)),
                    })
                  }
                />
              ))}
            </fieldset>
          )}
          {data.colors.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-medium">أسماء الألوان</legend>
              {data.colors.map((c) => (
                <Input
                  key={c.code}
                  id={`field-ar-colour-${c.code}`}
                  label={c.name || c.code}
                  maxLength={60}
                  value={ar.colors[c.code] ?? ""}
                  onChange={(e) => edit({ colors: { ...ar.colors, [c.code]: e.target.value } })}
                />
              ))}
            </fieldset>
          )}
          {(ar.fitNotes || data.details.fitNotes.trim()) && (
            <Textarea
              id="field-ar-fit"
              label="ملاحظات المقاس"
              rows={2}
              maxLength={500}
              value={ar.fitNotes}
              onChange={(e) => edit({ fitNotes: e.target.value })}
            />
          )}
          {(ar.modelInfo || data.details.modelInfo.trim()) && (
            <Input
              id="field-ar-model"
              label="معلومات الموديل"
              maxLength={200}
              value={ar.modelInfo}
              onChange={(e) => edit({ modelInfo: e.target.value })}
            />
          )}
          <Input
            id="field-ar-seo-title"
            label="عنوان البحث"
            maxLength={70}
            value={ar.seo.title}
            onChange={(e) => edit({ seo: { ...ar.seo, title: e.target.value } })}
          />
          <Textarea
            id="field-ar-seo-description"
            label="وصف البحث"
            rows={2}
            maxLength={160}
            value={ar.seo.description}
            onChange={(e) => edit({ seo: { ...ar.seo, description: e.target.value } })}
          />
        </div>
      )}
    </div>
  );
}
