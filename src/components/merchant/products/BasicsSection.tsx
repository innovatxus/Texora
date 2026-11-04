"use client";

import { useMemo } from "react";
import { Input, Select, Textarea } from "@/components/primitives";
import { MERCHANT_LIMITS } from "@/config/merchant";
import { productConfigFor } from "@/config/product-attributes";
import { productNameSuggestions } from "@/config/product-names";
import { checkProductName } from "@/lib/merchant/product-name";
import { AiSuggest } from "./AiSuggest";
import { MediaSection } from "./MediaSection";
import { suggestStyleId } from "@/lib/merchant/editor";
import { SIZE_RUNS } from "@/config/merchant";
import type { SectionProps } from "./types";

const P = MERCHANT_LIMITS.product;

/** Name, photos, description, highlights, category (a leaf is required) and style id. */
export function BasicsSection(props: SectionProps) {
  const { data, update, context, errors } = props;
  const [department = "", leaf = ""] = data.categoryKey.split("/");
  const departmentOptions = [
    ...new Set(context.categories.map((c) => c.categoryKey.split("/")[0] ?? "")),
  ].map((d) => ({ value: d, label: d === "women" ? "Women" : "Men" }));
  const leafOptions = context.categories
    .filter((c) => c.categoryKey.startsWith(`${department}/`))
    .map((c) => ({ value: c.categoryKey.split("/")[1] ?? "", label: c.label }));

  const nameSuggestions = useMemo(
    () => productNameSuggestions(leaf ? data.categoryKey : ""),
    [leaf, data.categoryKey],
  );
  const nameCheck = useMemo(() => checkProductName(data.name), [data.name]);

  const chooseCategory = (key: string) =>
    update((current) => {
      const config = productConfigFor(key);
      const firstRun = config ? SIZE_RUNS[config.sizeType][0] : undefined;
      return {
        categoryKey: key,
        // The size run follows the category; fits are limited to what it allows.
        ...(config && current.categoryKey !== key
          ? {
              sizes: firstRun && !firstRun.allowCustom ? [] : current.sizes,
              fits: current.fits.filter((f) => config.fitFamilies.includes(f)).length
                ? current.fits.filter((f) => config.fitFamilies.includes(f))
                : ["regular"],
              attributes: {},
            }
          : {}),
        ...(current.styleId
          ? {}
          : {
              styleId: suggestStyleId(
                context.shop.slug,
                context.shop.id,
                key,
                context.productCount,
              ),
            }),
      };
    });

  return (
    <div className="flex flex-col gap-6">
      <Input
        id="field-name"
        label="Product name"
        required
        maxLength={P.nameMax}
        hint={`${data.name.length}/${P.nameMax}`}
        value={data.name}
        onChange={(e) => update({ name: e.target.value })}
        error={errors["field-name"]}
        list="product-name-suggestions"
        autoComplete="off"
        spellCheck
      />
      <datalist id="product-name-suggestions">
        {nameSuggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {nameCheck.suggestion && (
        <div
          role="status"
          className="-mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border border-line bg-surface-muted px-4 py-3 text-sm"
        >
          <span>
            Did you mean <strong className="font-medium">{nameCheck.suggestion}</strong>?
          </span>
          <button
            type="button"
            onClick={() => nameCheck.suggestion && update({ name: nameCheck.suggestion })}
            className="min-h-11 underline underline-offset-4"
          >
            Use this name
          </button>
        </div>
      )}
      <AiSuggest
        field="name"
        label="product name"
        value={data.name}
        data={data}
        onUse={(name) => update({ name })}
      />
      <section aria-labelledby="photos-title" className="flex flex-col gap-3">
        <h3 id="photos-title" className="font-medium">
          Photos
        </h3>
        <MediaSection {...props} />
      </section>
      <Textarea
        id="field-description"
        label="Description"
        rows={6}
        maxLength={P.descriptionMax}
        hint={`${data.description.length}/${P.descriptionMax}`}
        value={data.description}
        onChange={(e) => update({ description: e.target.value })}
        error={errors["field-description"]}
      />
      <AiSuggest
        field="description"
        label="description"
        value={data.description}
        data={data}
        onUse={(description) => update({ description })}
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">Highlights (up to {P.highlightsMax})</legend>
        {data.highlights.map((h, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex items-end gap-2">
              <Input
                label={`Highlight ${i + 1}`}
                className="flex-1"
                maxLength={P.highlightMax}
                value={h}
                onChange={(e) =>
                  update((c) => ({
                    highlights: c.highlights.map((x, j) => (j === i ? e.target.value : x)),
                  }))
                }
              />
              <button
                type="button"
                onClick={() =>
                  update((c) => ({ highlights: c.highlights.filter((_, j) => j !== i) }))
                }
                className="min-h-11 px-2 text-sm underline underline-offset-4"
              >
                Remove<span className="sr-only"> highlight {i + 1}</span>
              </button>
            </div>
            <AiSuggest
              field="highlight"
              label={`highlight ${i + 1}`}
              value={h}
              data={data}
              onUse={(text) =>
                update((c) => ({
                  highlights: c.highlights.map((x, j) => (j === i ? text : x)),
                }))
              }
            />
          </div>
        ))}
        {data.highlights.length < P.highlightsMax && (
          <button
            type="button"
            onClick={() => update((c) => ({ highlights: [...c.highlights, ""] }))}
            className="min-h-11 self-start text-sm underline underline-offset-4"
          >
            Add a highlight
          </button>
        )}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          id="field-department"
          label="Department"
          required
          placeholder="Choose a department"
          options={departmentOptions}
          value={department}
          onChange={(e) => update({ categoryKey: e.target.value ? `${e.target.value}/` : "" })}
        />
        <Select
          id="field-category"
          label="Category"
          required
          placeholder="Choose a category"
          options={leafOptions}
          value={leaf}
          disabled={!department}
          onChange={(e) => e.target.value && chooseCategory(`${department}/${e.target.value}`)}
          error={errors["field-category"]}
          hint="Drives the sizes and details we ask for."
        />
      </div>
      <Input
        id="field-style"
        label="Style ID"
        hint="Your own reference; also the start of each SKU. Unique in your shop."
        maxLength={40}
        value={data.styleId}
        onChange={(e) => update({ styleId: e.target.value.toUpperCase() })}
        error={errors["field-style"]}
      />
    </div>
  );
}
