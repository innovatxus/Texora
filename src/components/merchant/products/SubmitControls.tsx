"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/feedback/Modal";
import { Button, ButtonLink } from "@/components/primitives";
import { MERCHANT_LIMITS } from "@/config/merchant";
import type { SeoSuggestion } from "@/lib/ai/product-text";
import { suggestProductSeoAction } from "@/lib/merchant/actions/ai";
import { submitProductAction, unpublishProductAction } from "@/lib/merchant/actions/products";
import type { PublishProblem } from "@/lib/merchant/publishing/validate";
import type { ProductStatus } from "@/lib/validation/catalog";
import type { ProductDraftData } from "@/lib/validation/merchant";
import { productFacts } from "./AiSuggest";
import type { DraftUpdate } from "./types";
import { useRouter, useT } from "@/i18n/client";
import { problemText } from "@/lib/merchant/problem-text";

/** What the merchant is told after submitting, by the product's new status. */
const DONE: Partial<Record<ProductStatus, { title: string; text: string }>> = {
  in_review: {
    title: "Submitted for review",
    text: "Submitted for review — we usually reply within 1 business day. We'll email you when it's approved or if anything needs changing.",
  },
  scheduled: { title: "Scheduled", text: "Scheduled. It goes live at the time you set." },
  live: { title: "Published", text: "Published. It can take a minute to appear in search." },
};

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The AI's search details, or null when they're no different from the merchant's. */
function changedSeo(data: ProductDraftData, ai: SeoSuggestion): SeoSuggestion | null {
  const keywords = ai.keywords.slice(0, MERCHANT_LIMITS.product.keywordsMax);
  const next = {
    title: ai.title || data.seo.title,
    description: ai.description || data.seo.description,
    keywords: keywords.length ? keywords : [...data.searchKeywords],
  };
  const keywordsSame =
    next.keywords.length === data.searchKeywords.length &&
    next.keywords.every((k) => data.searchKeywords.some((c) => same(c, k)));
  return same(next.title, data.seo.title) &&
    same(next.description, data.seo.description) &&
    keywordsSame
    ? null
    : next;
}

/**
 * "Submit for review" (or "Publish" for trusted merchants, "Submit changes"
 * for a live product) and "Unpublish". First the AI checks the search
 * details and shows its corrections to accept or skip; then it saves, and if
 * anything blocks publishing, a dialog lists every problem with a link to
 * the field. If the AI isn't available, it submits as before.
 */
export function SubmitControls({
  productId,
  status,
  trusted,
  data,
  update,
  dirty,
  saveNow,
}: {
  productId: string;
  status: ProductStatus;
  trusted: boolean;
  data: ProductDraftData;
  update: DraftUpdate;
  dirty: boolean;
  saveNow: () => Promise<boolean>;
}) {
  const t = useT();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [problems, setProblems] = useState<PublishProblem[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [seoReview, setSeoReview] = useState<SeoSuggestion | null>(null);
  const [sendAfterUpdate, setSendAfterUpdate] = useState(false);
  /** After a successful submit: what happened, for the "what next?" prompt. */
  const [done, setDone] = useState<ProductStatus | null>(null);

  const label = trusted ? "Publish" : status === "live" ? "Submit changes" : "Submit for review";
  const canSubmit = status !== "in_review" && status !== "archived";

  const submit = async () => {
    setPending(true);
    setMessage(data.name.trim() ? t("Checking your search details with AI…") : null);
    if (data.name.trim()) {
      const ai = await suggestProductSeoAction({
        productId,
        data,
        facts: productFacts(data),
        current: {
          title: data.seo.title,
          description: data.seo.description,
          keywords: data.searchKeywords,
        },
      });
      const changed = ai.ok ? changedSeo(data, ai.data) : null;
      if (changed) {
        setPending(false);
        setMessage(null);
        setSeoReview(changed);
        return;
      }
    }
    await send();
  };

  const send = async () => {
    setPending(true);
    setMessage(null);
    if (dirty && !(await saveNow())) {
      setPending(false);
      setMessage(t("Save your changes first."));
      return;
    }
    const result = await submitProductAction({ productId });
    setPending(false);
    if (!result.ok) {
      setMessage(result.error.message);
      return;
    }
    if (result.data.problems.length > 0) {
      setProblems(result.data.problems);
      return;
    }
    // Done here: confirm it and ask what's next.
    const status = result.data.status ?? "in_review";
    setDone(status);
    setMessage(DONE[status]?.text ?? null);
    router.refresh();
  };

  // After "Use these", submit once the editor has the AI's search details.
  // The timeout lets the autosave hook take in the new draft first.
  useEffect(() => {
    if (!sendAfterUpdate) return;
    const timer = setTimeout(() => {
      setSendAfterUpdate(false);
      void send();
    }, 0);
    return () => clearTimeout(timer);
    // send uses this render's draft; it only needs to run once per accept.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendAfterUpdate]);

  const acceptAiSeo = (seo: SeoSuggestion) => {
    update({
      seo: { title: seo.title, description: seo.description },
      searchKeywords: seo.keywords,
    });
    setSeoReview(null);
    setPending(true);
    setSendAfterUpdate(true);
  };

  const unpublish = async () => {
    if (!window.confirm("Take this product off sale? It stays as a draft.")) return;
    setPending(true);
    const result = await unpublishProductAction({ productId });
    setPending(false);
    setMessage(result.ok ? t("Unpublished. It's a draft again.") : result.error.message);
    if (result.ok) router.refresh();
  };

  return (
    <>
      {message && (
        <p role="status" className="w-full text-sm text-ink-soft sm:w-auto">
          {message}
        </p>
      )}
      {(status === "live" || status === "scheduled" || status === "in_review") && (
        <Button
          type="button"
          variant="tertiary"
          onClick={() => void unpublish()}
          disabled={pending}
        >
          {t("Unpublish")}
        </Button>
      )}
      {canSubmit && (
        <Button type="button" onClick={() => void submit()} loading={pending}>
          {label}
        </Button>
      )}
      {seoReview && (
        <Modal
          open
          onOpenChange={(open) => !open && setSeoReview(null)}
          title={t("Search details checked by AI")}
          description={t(
            "We corrected how this product shows in search. Check them before you submit.",
          )}
        >
          <dl className="flex flex-col gap-4 text-sm">
            {(
              [
                ["Search title", data.seo.title, seoReview.title],
                ["Search description", data.seo.description, seoReview.description],
                ["Keywords", data.searchKeywords.join(", "), seoReview.keywords.join(", ")],
              ] as const
            ).map(([label, before, after]) => (
              <div key={label} className="flex flex-col gap-1">
                <dt className="font-medium">{label}</dt>
                <dd className="border border-line bg-brand-tint p-3 text-ink">{after}</dd>
                {!same(before, after) && (
                  <dd className="text-ink-soft">
                    {before.trim()
                      ? t("Yours: {before}", { before: before })
                      : t("You hadn't filled this in.")}
                  </dd>
                )}
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="button" onClick={() => acceptAiSeo(seoReview)}>
              {t("Use these and {toLowerCase}", { toLowerCase: label.toLowerCase() })}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSeoReview(null);
                void send();
              }}
            >
              {t("Keep mine and {toLowerCase}", { toLowerCase: label.toLowerCase() })}
            </Button>
          </div>
        </Modal>
      )}
      {done && (
        <Modal
          open
          onOpenChange={(open) => !open && setDone(null)}
          title={`${DONE[done]?.title ?? "Saved"}${data.name.trim() ? `: ${data.name.trim()}` : ""}`}
          description={DONE[done]?.text ?? t("Your product is saved.")}
        >
          <p className="text-sm text-ink-soft">{t("What would you like to do next?")}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink href="/merchant/products/new">{t("Add a new product")}</ButtonLink>
            <ButtonLink href="/merchant" variant="secondary">
              {t("Back to my store")}
            </ButtonLink>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 text-sm">
            <a
              href={`/merchant/products?submitted=${encodeURIComponent(productId)}`}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {t("See all my products")}
            </a>
            <button
              type="button"
              onClick={() => setDone(null)}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {t("Stay on this product")}
            </button>
          </div>
        </Modal>
      )}
      {problems && (
        <Modal
          open
          onOpenChange={(open) => !open && setProblems(null)}
          title={t("Before this can go live")}
          description={t("Fix these, then submit again.")}
        >
          <ul className="flex list-disc flex-col gap-2 ps-5 text-sm">
            {problems.map((p) => (
              <li key={p.message}>
                {p.field ? (
                  <a
                    href={`#${p.field}`}
                    onClick={() => setProblems(null)}
                    className="underline underline-offset-4"
                  >
                    {problemText(t, p.message)}
                  </a>
                ) : (
                  problemText(t, p.message)
                )}
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}
