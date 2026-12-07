"use client";

import { useEffect, useRef, useState } from "react";
import { buttonVariants, Spinner } from "@/components/primitives";
import { factsFromDraft, type AiTextField, type ProductFacts } from "@/lib/ai/product-text";
import { cn } from "@/lib/utils/cn";
import {
  refreshProductKeywordsAction,
  suggestProductSeoAction,
  suggestProductTextAction,
} from "@/lib/merchant/actions/ai";
import type { ProductDraftData } from "@/lib/validation/merchant";
import type { DraftUpdate } from "./types";
import { useT } from "@/i18n/client";

/** The AI actions as small outlined buttons, so they read as something to press. */
export const AI_BUTTON = cn(
  buttonVariants({ variant: "secondary", size: "sm" }),
  "min-h-11 self-start disabled:cursor-wait",
);

/** What the AI is told about the product: only what the merchant has entered. */
export const productFacts: (data: ProductDraftData) => ProductFacts = factsFromDraft;

/**
 * Search keywords: always written by AI from the saved product details and
 * photos, never typed. They're written once when the section comes into view
 * (if there are none yet), on request, and again every time the product is
 * submitted.
 */
export function AiKeywords({
  productId,
  data,
  update,
}: {
  productId: string;
  data: ProductDraftData;
  update: DraftUpdate;
}) {
  const t = useT();
  const box = useRef<HTMLDivElement | null>(null);
  const tried = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  }, [data]);
  const keywords = data.searchKeywords;
  const ready = data.name.trim().length > 0 || data.colors.some((c) => c.images.length > 0);

  const refresh = async () => {
    setPending(true);
    setError(null);
    // The latest editor state, so photos added a moment ago count before autosave stores them.
    const result = await refreshProductKeywordsAction({ productId, data: latest.current });
    setPending(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    update({ searchKeywords: result.data.keywords });
  };

  const empty = keywords.length === 0;
  useEffect(() => {
    const node = box.current;
    if (!node || tried.current || !ready || !empty) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting) || tried.current) return;
      tried.current = true;
      observer.disconnect();
      void refresh();
    });
    observer.observe(node);
    return () => observer.disconnect();
    // refresh only needs the product id, which doesn't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, empty]);

  return (
    <section
      ref={box}
      aria-labelledby="keywords-title"
      className="flex flex-col gap-3 border border-line bg-brand-tint p-4"
    >
      <h3 id="keywords-title" className="text-sm font-medium">
        {t("Search keywords")}
      </h3>
      <p className="text-sm text-ink-soft">
        {t(
          "Texora's AI writes these from your product details and photos, and updates them each time you submit, so shoppers find your product by what it really is.",
        )}
      </p>
      {keywords.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label={t("Keywords")}>
          {keywords.map((k) => (
            <li key={k} className="border border-line bg-surface px-3 py-1.5 text-sm">
              {k}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">
          {ready
            ? pending
              ? t("Writing keywords…")
              : t("No keywords yet.")
            : t("Add a product name or photo and AI will write them.")}
        </p>
      )}
      <button
        type="button"
        disabled={pending || !ready}
        aria-busy={pending || undefined}
        onClick={() => void refresh()}
        className={AI_BUTTON}
      >
        {pending ? <Spinner /> : <span aria-hidden="true">✦</span>}
        {pending
          ? t("Writing…")
          : keywords.length
            ? t("Refresh keywords with AI")
            : t("Write keywords with AI")}
      </button>
      <div aria-live="polite" className="text-sm">
        {error && <p className="text-sale">{error}</p>}
      </div>
    </section>
  );
}

/**
 * "Suggest with AI" under a text field: three options (corrections of what's
 * there, or new text when it's empty), written from the details and, with a
 * product id, the photos; each with "Use this". Nothing changes until the
 * merchant picks one.
 */
export function AiSuggest({
  field,
  value,
  data,
  onUse,
  label,
  productId,
}: {
  /** With it, the AI also looks at the product's photos. */
  productId?: string;
  field: AiTextField;
  value: string;
  data: ProductDraftData;
  onUse: (text: string) => void;
  /** Names the field for screen readers ("product name"). */
  label: string;
}) {
  const t = useT();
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
      ...(productId ? { productId, data } : {}),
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
        aria-busy={pending || undefined}
        className={AI_BUTTON}
      >
        {pending ? <Spinner /> : <span aria-hidden="true">✦</span>}
        {value.trim() ? t("Correct with AI") : t("Suggest with AI")}
        <span className="sr-only"> {t("for the {label}", { label: label })}</span>
      </button>
      <div aria-live="polite">
        {error && <p className="text-sm text-sale">{error}</p>}
        {suggestions.length > 0 && (
          <div className="flex flex-col gap-2 border border-line bg-brand-tint p-3">
            <p className="text-xs font-medium tracking-wide text-ink-soft uppercase">
              {t("AI suggestions: check them before you use one")}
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
                    {t("Use this")}
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setSuggestions([])}
              className="min-h-11 self-start text-sm underline underline-offset-4"
            >
              {t("Close suggestions")}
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
export function AiSeoFill({
  data,
  update,
  productId,
}: {
  data: ProductDraftData;
  update: DraftUpdate;
  productId?: string;
}) {
  const t = useT();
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
    const result = await suggestProductSeoAction({
      facts: productFacts(latest.current),
      ...(productId ? { productId, data: latest.current } : {}),
    });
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
    }));
    setMessage(t("Filled with AI from your photos and details. Check and edit them as you like."));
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
      <p className="text-sm font-medium">{t("Search details")}</p>
      <p className="text-sm text-ink-soft">
        {ready
          ? t("AI writes the search title and description from your product details.")
          : t("Add a product name and AI will write these for you.")}
      </p>
      <button
        type="button"
        disabled={pending || !ready}
        aria-busy={pending || undefined}
        onClick={() => void fill(true)}
        className={AI_BUTTON}
      >
        {pending ? <Spinner /> : <span aria-hidden="true">✦</span>}
        {pending ? t("Writing…") : t("Fill search details with AI")}
      </button>
      <div aria-live="polite" className="text-sm">
        {error && <p className="text-sale">{error}</p>}
        {!error && message && <p className="text-ink-soft">{message}</p>}
      </div>
    </div>
  );
}
