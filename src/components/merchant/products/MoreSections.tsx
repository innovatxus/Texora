"use client";

import { Input, Select, Textarea } from "@/components/primitives";
import { CARE_GROUPS, toggleCareLine } from "@/config/care";
import { PROCESSING_TIMES } from "@/config/merchant";
import { isBeautyCategory } from "@/config/product-attributes";
import { suggestProductSlug, suggestSeoDescription, suggestSeoTitle } from "@/lib/merchant/editor";
import { PRODUCT_STATUS_LABELS } from "@/lib/catalog/product-status";
import { AiKeywords, AiSeoFill, AiSuggest } from "./AiSuggest";
import type { SectionProps } from "./types";
import { useT } from "@/i18n/client";

const numberOrNull = (value: string) =>
  value.trim() === "" ? null : Math.max(0, Number(value) || 0);

/**
 * Fit notes, care lines and the size guide (platform or the merchant's own
 * table). Cosmetics have no fit or size guide: their lines say how to use
 * the product and what's in it.
 */
export function DetailsSection({ data, update, context }: SectionProps) {
  const t = useT();
  const d = data.details;
  const beauty = isBeautyCategory(data.categoryKey);
  const set = (patch: Partial<typeof d>) =>
    update((c) => ({ details: { ...c.details, ...patch } }));
  const guide = d.customGuide.length
    ? d.customGuide
    : [
        ["Size", "Bust", "Waist", "Hip"],
        ["", "", "", ""],
      ];

  return (
    <div className="flex flex-col gap-6">
      {!beauty && (
        <>
          <Textarea
            id="field-fit-notes"
            label={t("Fit notes")}
            rows={3}
            maxLength={500}
            hint={t("For example, “Relaxed fit; size down for a closer fit.”")}
            value={d.fitNotes}
            onChange={(e) => set({ fitNotes: e.target.value })}
          />
          <AiSuggest
            productId={context.productId}
            field="fitNotes"
            label={t("fit notes")}
            value={d.fitNotes}
            data={data}
            onUse={(fitNotes) => set({ fitNotes })}
          />
        </>
      )}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">
          {beauty ? t("How to use & ingredients") : t("Care")}
        </legend>
        <p className="text-sm text-ink-soft">
          {beauty
            ? t(
                "One line each: how to apply it, key ingredients, skin or hair type, and how to store it.",
              )
            : t("Click the instructions that apply. Click again to remove one.")}
        </p>
        {!beauty &&
          CARE_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-2">
              <p className="text-xs font-medium tracking-wide text-ink-soft uppercase">
                {group.title}
              </p>
              <div className="flex flex-wrap gap-2">
                {group.options.map((option) => {
                  const on = d.care.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={on}
                      disabled={!on && d.care.filter((l) => l.trim()).length >= 8}
                      onClick={() => set({ care: toggleCareLine(d.care, option) })}
                      className={
                        on
                          ? "min-h-11 border border-ink bg-ink px-3 text-sm text-surface"
                          : "min-h-11 border border-ink-subtle bg-surface px-3 text-sm hover:border-ink disabled:border-line disabled:text-ink-subtle"
                      }
                    >
                      {on && <span aria-hidden="true">✓ </span>}
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        <p className="mt-2 text-sm font-medium">
          {beauty ? t("Your lines") : t("Your care lines")}
        </p>
        {d.care.length === 0 && (
          <p className="text-sm text-ink-soft">
            {beauty
              ? t("None yet: write your first line.")
              : t("None yet: pick from above or write your own.")}
          </p>
        )}
        {d.care.map((line, i) => (
          <div key={i} className="flex items-end gap-2">
            <Input
              label={
                beauty
                  ? t("Line {value1}", { value1: i + 1 })
                  : t("Care line {value1}", { value1: i + 1 })
              }
              className="flex-1"
              maxLength={200}
              value={line}
              onChange={(e) => set({ care: d.care.map((x, j) => (j === i ? e.target.value : x)) })}
            />
            <button
              type="button"
              onClick={() => set({ care: d.care.filter((_, j) => j !== i) })}
              className="min-h-11 px-2 text-sm underline underline-offset-4"
            >
              {t("Remove")}
              <span className="sr-only">
                {" "}
                {beauty ? t("line {i}", { i: i + 1 }) : t("care line {i}", { i: i + 1 })}
              </span>
            </button>
          </div>
        ))}
        {d.care.length < 8 && (
          <button
            type="button"
            onClick={() => set({ care: [...d.care, ""] })}
            className="min-h-11 self-start text-sm underline underline-offset-4"
          >
            {beauty ? t("Add a line") : t("Write your own care line")}
          </button>
        )}
      </fieldset>
      {!beauty && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-medium">{t("Size guide")}</legend>
          {(
            [
              ["platform", "Use Texora's size guide for this category"],
              ["custom", "Use my own measurements"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 items-center gap-3">
              <input
                type="radio"
                name="size-guide"
                className="accent-ink"
                checked={d.sizeGuide === value}
                onChange={() =>
                  set({
                    sizeGuide: value,
                    ...(value === "custom" && !d.customGuide.length ? { customGuide: guide } : {}),
                  })
                }
              />
              {label}
            </label>
          ))}
          {d.sizeGuide === "custom" && (
            <div
              className="overflow-x-auto"
              role="region"
              aria-label={t("Your size guide")}
              tabIndex={0}
            >
              <table className="border-collapse text-sm">
                <tbody>
                  {guide.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, c) => (
                        <td key={c} className="p-1">
                          <input
                            aria-label={
                              r === 0
                                ? t("Column {value1} heading", { value1: c + 1 })
                                : t("{value1}, row {r}", {
                                    value1: guide[0]?.[c] || `Column ${c + 1}`,
                                    r: r,
                                  })
                            }
                            value={cell}
                            maxLength={30}
                            onChange={(e) =>
                              set({
                                customGuide: guide.map((x, i) =>
                                  i === r ? x.map((y, j) => (j === c ? e.target.value : y)) : x,
                                ),
                              })
                            }
                            className={`h-11 w-24 border border-ink-subtle bg-surface px-2 ${r === 0 ? "font-medium" : ""}`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-2 flex gap-4 text-sm">
                <button
                  type="button"
                  disabled={guide.length >= 30}
                  onClick={() => set({ customGuide: [...guide, guide[0]?.map(() => "") ?? []] })}
                  className="min-h-11 underline underline-offset-4"
                >
                  {t("Add a row")}
                </button>
                <button
                  type="button"
                  disabled={(guide[0]?.length ?? 0) >= 10}
                  onClick={() => set({ customGuide: guide.map((row) => [...row, ""]) })}
                  className="min-h-11 underline underline-offset-4"
                >
                  {t("Add a column")}
                </button>
              </div>
            </div>
          )}
        </fieldset>
      )}
    </div>
  );
}

/** Package size and weight defaults (variants inherit the weight), ships-from and processing time. */
export function ShippingSection({ data, update, context }: SectionProps) {
  const t = useT();
  const s = data.shipping;
  const set = (patch: Partial<typeof s>) =>
    update((c) => ({ shipping: { ...c.shipping, ...patch } }));
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <Input
          id="field-weight"
          label={t("Weight (g)")}
          inputMode="numeric"
          value={s.weightGrams ?? ""}
          onChange={(e) => set({ weightGrams: numberOrNull(e.target.value) })}
          hint={t("Used for new variants.")}
        />
        <Input
          label={t("Length (cm)")}
          inputMode="decimal"
          value={s.lengthCm ?? ""}
          onChange={(e) => set({ lengthCm: numberOrNull(e.target.value) })}
        />
        <Input
          label={t("Width (cm)")}
          inputMode="decimal"
          value={s.widthCm ?? ""}
          onChange={(e) => set({ widthCm: numberOrNull(e.target.value) })}
        />
        <Input
          label={t("Height (cm)")}
          inputMode="decimal"
          value={s.heightCm ?? ""}
          onChange={(e) => set({ heightCm: numberOrNull(e.target.value) })}
        />
      </div>
      <Select
        id="field-ships-from"
        label={t("Ships from")}
        placeholder={t("Shop default")}
        options={context.locations
          .filter((l) => l.shipFrom)
          .map((l) => ({ value: l.id, label: l.name }))}
        value={s.shipsFromLocationId}
        onChange={(e) => set({ shipsFromLocationId: e.target.value })}
      />
      <Select
        label={t("Processing time")}
        placeholder={t("Shop default")}
        options={PROCESSING_TIMES}
        value={s.processingTime}
        onChange={(e) => set({ processingTime: e.target.value as typeof s.processingTime })}
      />
    </div>
  );
}

/** Status and schedule, address, SEO title and description (generated, with counters) and AI-written keywords. */
export function SeoSection({ data, update, context, errors }: SectionProps) {
  const t = useT();
  const titleSuggestion = suggestSeoTitle(data.name || "Product", context.shop.name);
  const descriptionSuggestion = suggestSeoDescription(data.description);

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm">
        {t("Status:")} <strong>{t(PRODUCT_STATUS_LABELS[context.status])}</strong>
      </p>
      <Input
        id="field-publish-at"
        label={t("Publish on (optional)")}
        type="datetime-local"
        hint={t(
          "Goes live within the hour after this time, once approved. Leave empty to publish as soon as it's approved.",
        )}
        value={data.publishAt}
        onChange={(e) => update({ publishAt: e.target.value })}
      />
      <Input
        id="field-slug"
        label={t("Product address")}
        hint={t("texora.com/product/{value1}", {
          value1: data.slug || suggestProductSlug(data.name) || "your-product",
        })}
        maxLength={120}
        value={data.slug}
        placeholder={suggestProductSlug(data.name)}
        onChange={(e) => update({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
        error={errors["field-slug"]}
      />
      <AiSeoFill data={data} update={update} productId={context.productId} />
      <div className="flex flex-col gap-2">
        <Input
          id="field-seo-title"
          label={t("Search title")}
          maxLength={70}
          placeholder={titleSuggestion}
          hint={t("{length}/60 recommended", {
            length: (data.seo.title || titleSuggestion).length,
          })}
          value={data.seo.title}
          onChange={(e) => update((c) => ({ seo: { ...c.seo, title: e.target.value } }))}
        />
        <AiSuggest
          productId={context.productId}
          field="seoTitle"
          label={t("search title")}
          value={data.seo.title}
          data={data}
          onUse={(title) => update((c) => ({ seo: { ...c.seo, title } }))}
        />
        <button
          type="button"
          onClick={() => update((c) => ({ seo: { ...c.seo, title: titleSuggestion } }))}
          className="min-h-11 self-start text-sm underline underline-offset-4"
        >
          {t("Use suggestion")}
        </button>
      </div>
      <div className="flex flex-col gap-2">
        <Textarea
          id="field-seo-description"
          label={t("Search description")}
          rows={3}
          maxLength={160}
          placeholder={descriptionSuggestion}
          hint={`${(data.seo.description || descriptionSuggestion).length}/160`}
          value={data.seo.description}
          onChange={(e) => update((c) => ({ seo: { ...c.seo, description: e.target.value } }))}
        />
        <AiSuggest
          productId={context.productId}
          field="seoDescription"
          label={t("search description")}
          value={data.seo.description}
          data={data}
          onUse={(description) => update((c) => ({ seo: { ...c.seo, description } }))}
        />
        <button
          type="button"
          onClick={() => update((c) => ({ seo: { ...c.seo, description: descriptionSuggestion } }))}
          className="min-h-11 self-start text-sm underline underline-offset-4"
        >
          {t("Use suggestion")}
        </button>
      </div>
      <AiKeywords productId={context.productId} data={data} update={update} />
    </div>
  );
}
