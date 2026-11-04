"use client";

import { useEffect, useRef, useState } from "react";
import { MERCHANT_LIMITS } from "@/config/merchant";
import { Spinner } from "@/components/primitives";
import type { AiTextField, ProductFacts } from "@/lib/ai/product-text";
import { suggestProductSeoAction, suggestProductTextAction } from "@/lib/merchant/actions/ai";
import type { ProductDraftData } from "@/lib/validation/merchant";
import type { DraftUpdate } from "./types";

/** What the AI is told about the product: only what the merchant has entered. */
export function productFacts(data: ProductDraftData): ProductFacts {
  return {
    name: data.name,
    description: data.description,
    categoryKey: data.categoryKey,
    attributes: data.attributes,
    composition: data.composition,
    colours: data.colors.map((c) => c.name).filter(Boolean),
    highlights: data.highlights,
    fitNotes: data.details.fitNotes,
  };
}

/**
 * "Suggest with AI" under a text field: three options (corrections of what's
 * there, or new text when it's empty), each with "Use this". Nothing changes
 * until the merchant picks one.
 */
export function AiSuggest({
  field,
  value,
  data,
  onUse,
  label,
}: {
  field: AiTextField;
  value: string;
  data: ProductDraftData;
  onUse: (text: string) => void;
  /** Names the field for screen readers ("product name"). */
  label: string;
}) {
  const [pending, setPending] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setPending(true);
    setError(null);
    const result = await suggestProductTextAction({
      field,
      current: value,
      facts: productFacts(data),
    });
    setPending(false);
    if (!result.ok) {
      setSuggestions([]);
      setError(result.error.message);
      return;
    }
    setSuggestions(result.data.suggestions);
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => void ask()}
        disabled={pending}
        className="flex min-h-11 items-center gap-2 self-start text-sm font-medium text-brand underline underline-offset-4 disabled:text-ink-subtle"
      >
        {pending ? <Spinner /> : <span aria-hidden="true">✦</span>}
        {value.trim() ? "Correct with AI" : "Suggest with AI"}
        <span className="sr-only"> for the {label}</span>
      </button>
      <div aria-live="polite">
        {error && <p className="text-sm text-sale">{error}</p>}
        {suggestions.length > 0 && (
          <div className="flex flex-col gap-2 border border-line bg-brand-tint p-3">
            <p className="text-xs font-medium tracking-wide text-ink-soft uppercase">
              AI suggestions: check them before you use one
            </p>
            <ul className="flex flex-col gap-2">
              {suggestions.map((text) => (
                <li
                  key={text}
                  className="flex flex-col gap-1 border border-line bg-surface p-3 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                >
                  <span className="whitespace-pre-line text-ink">{text}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onUse(text);
                      setSuggestions([]);
                    }}
                    className="min-h-11 shrink-0 self-start underline underline-offset-4"
                  >
                    Use this
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setSuggestions([])}
              className="min-h-11 self-start text-sm underline underline-offset-4"
            >
              Close suggestions
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Fills the search title, description and keywords with AI. It runs by
 * itself once, when the section comes into view with a product name and
 * empty search fields; the button runs it again. Only empty fields are
 * filled automatically; the button replaces the title and description.
 */
export function AiSeoFill({ data, update }: { data: ProductDraftData; update: DraftUpdate }) {
  const box = useRef<HTMLDivElement | null>(null);
  const tried = useRef(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  }, [data]);

  const fill = async (replace: boolean) => {
    setPending(true);
    setError(null);
    const result = await suggestProductSeoAction({ facts: productFacts(latest.current) });
    setPending(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    const seo = result.data;
    update((current) => ({
      seo: {
        title: seo.title && (replace || !current.seo.title) ? seo.title : current.seo.title,
        description:
          seo.description && (replace || !current.seo.description)
            ? seo.description
            : current.seo.description,
      },
      searchKeywords: [...new Set([...current.searchKeywords, ...seo.keywords])].slice(
        0,
        MERCHANT_LIMITS.product.keywordsMax,
      ),
    }));
    setMessage("Filled with AI from your product details. Check and edit them as you like.");
  };

  const ready = data.name.trim().length > 0;
  const empty = !data.seo.title && !data.seo.description;
  useEffect(() => {
    const node = box.current;
    if (!node || tried.current || !ready || !empty) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting) || tried.current) return;
      tried.current = true;
      observer.disconnect();
      void fill(false);
    });
    observer.observe(node);
    return () => observer.disconnect();
    // fill reads the latest draft through a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, empty]);

  return (
    <div ref={box} className="flex flex-col gap-2 border border-line bg-brand-tint p-4">
      <p className="text-sm font-medium">Search details</p>
      <p className="text-sm text-ink-soft">
        {ready
          ? "AI writes the search title, description and keywords from your product details."
          : "Add a product name and AI will write these for you."}
      </p>
      <button
        type="button"
        disabled={pending || !ready}
        onClick={() => void fill(true)}
        className="flex min-h-11 items-center gap-2 self-start text-sm font-medium text-brand underline underline-offset-4 disabled:text-ink-subtle"
      >
        {pending ? <Spinner /> : <span aria-hidden="true">✦</span>}
        {pending ? "Writing…" : "Fill search details with AI"}
      </button>
      <div aria-live="polite" className="text-sm">
        {error && <p className="text-sale">{error}</p>}
        {!error && message && <p className="text-ink-soft">{message}</p>}
      </div>
    </div>
  );
}
