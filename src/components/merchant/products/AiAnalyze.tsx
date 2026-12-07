"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/primitives";
import { categoryChange } from "@/lib/merchant/editor";
import {
  applyChanges,
  planAiFill,
  snapshotFor,
  type AiChange,
  type AiFillPlan,
} from "@/lib/merchant/ai-fill";
import { analyzeProductAction } from "@/lib/merchant/actions/ai";
import type { ProductDraftData } from "@/lib/validation/merchant";
import { useUploadStore } from "@/stores/uploads";
import { AI_BUTTON } from "./AiSuggest";
import type { SectionProps } from "./types";
import { useT } from "@/i18n/client";

/** Wait this long after the last photo lands before studying them. */
const SETTLE_MS = 1500;

const photoCount = (data: ProductDraftData) =>
  data.colors.reduce((sum, c) => sum + c.images.length, 0);

/**
 * "Fill from photos" (AI product analysis). When the first photos finish
 * uploading, the AI studies them together with everything entered so far:
 * empty fields are filled at once (with Undo), anything the photos contradict
 * is offered as a correction, and rewording of the merchant's own text is
 * optional. "Analyse again" re-checks after the merchant adds details.
 */
export function AiAnalyze({ data, update, context }: SectionProps) {
  const t = useT();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState("");
  const [plan, setPlan] = useState<AiFillPlan | null>(null);
  const [undo, setUndo] = useState<Partial<ProductDraftData> | null>(null);
  const [resolved, setResolved] = useState<ReadonlySet<string>>(new Set());

  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  }, [data]);

  const photos = photoCount(data);
  const uploading = useUploadStore((s) =>
    s.items.some(
      (u) =>
        u.ownerKey.startsWith(`product:${context.productId}:`) &&
        (u.status === "checking" || u.status === "uploading" || u.status === "processing"),
    ),
  );

  const run = async () => {
    setPending(true);
    setError(null);
    const result = await analyzeProductAction({
      productId: context.productId,
      data: latest.current,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    const { analysis } = result.data;
    const current = latest.current;
    const next = planAiFill(current, analysis, (draft, key) =>
      categoryChange(draft, key, context.shop, context.productCount),
    );
    setSummary(analysis.summary);
    setResolved(new Set());
    setPlan(next);
    if (next.filled.length > 0) {
      setUndo(snapshotFor(current, next.filled));
      update((draft) => applyChanges(draft, next.filled));
    } else {
      setUndo(null);
    }
  };

  // Automatically, once, when photos have landed and settled: for the first
  // photos of a product, or a product with no name or description yet.
  const auto = useRef(false);
  const [startedEmpty] = useState(photos === 0);
  const fresh = startedEmpty || (!data.name.trim() && !data.description.trim());
  useEffect(() => {
    if (auto.current || pending || uploading || photos === 0 || !fresh) return;
    const timer = window.setTimeout(() => {
      auto.current = true;
      void run();
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
    // run reads the latest draft through a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos, uploading, fresh, pending]);

  const resolve = (id: string) => setResolved((s) => new Set([...s, id]));
  const accept = (changes: readonly AiChange[]) => {
    update((draft) => applyChanges(draft, changes));
    setResolved((s) => new Set([...s, ...changes.map((c) => c.id)]));
  };

  const corrections = plan?.corrections.filter((c) => !resolved.has(c.id)) ?? [];
  const improvements = plan?.improvements.filter((c) => !resolved.has(c.id)) ?? [];

  return (
    <section
      aria-labelledby="ai-analyze-title"
      className="flex flex-col gap-4 border border-line bg-brand-tint p-4 sm:p-5"
    >
      <div className="flex flex-col gap-1">
        <h3 id="ai-analyze-title" className="flex items-center gap-2 font-medium">
          <span aria-hidden="true" className="text-brand">
            ✦
          </span>
          {t("Fill in from your photos")}
        </h3>
        <p className="text-sm text-ink-soft">
          {photos === 0
            ? t(
                "Add a photo and Texora's AI will study it, then fill in the name, description, category, details and search information for you.",
              )
            : t(
                "Texora's AI studies your photos with everything you've entered. It fills empty fields, and flags anything your photos contradict for you to check.",
              )}
        </p>
      </div>

      <div aria-live="polite" className="flex flex-col gap-4 text-sm">
        {pending && (
          <p className="flex items-center gap-2 text-ink-soft">
            <Spinner /> {t("Studying your photos and details…")}
          </p>
        )}
        {error && <p className="text-sale">{error}</p>}

        {!pending && plan && (
          <>
            {summary && (
              <p className="border-s-2 border-brand bg-surface px-3 py-2 text-ink">
                <span className="font-medium">{t("What the AI sees:")} </span>
                {summary}
              </p>
            )}

            {plan.filled.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="font-medium text-success">
                  {t.plural(
                    plan.filled.length,
                    "Filled {count} field for you. Check them below and edit anything you like.",
                    "Filled {count} fields for you. Check them below and edit anything you like.",
                  )}
                </p>
                <ul className="flex flex-wrap gap-2" aria-label={t("Filled by AI")}>
                  {plan.filled.map((c) => (
                    <li key={c.id} className="border border-line bg-surface px-2.5 py-1 text-xs">
                      {c.label}
                    </li>
                  ))}
                </ul>
                {undo && (
                  <button
                    type="button"
                    onClick={() => {
                      update(undo);
                      setUndo(null);
                      setPlan((p) => (p ? { ...p, filled: [] } : p));
                    }}
                    className="min-h-11 self-start underline underline-offset-4"
                  >
                    {t("Undo what the AI filled")}
                  </button>
                )}
              </div>
            )}

            {corrections.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-warning">
                    {t.plural(
                      corrections.length,
                      "Your photos suggest a change",
                      "Your photos suggest {count} changes",
                    )}
                  </p>
                  {corrections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => accept(corrections)}
                      className="min-h-11 underline underline-offset-4"
                    >
                      {t("Use all")}
                    </button>
                  )}
                </div>
                <ul className="flex flex-col gap-2">
                  {corrections.map((c) => (
                    <ChangeRow
                      key={c.id}
                      change={c}
                      onUse={() => accept([c])}
                      onKeep={() => resolve(c.id)}
                    />
                  ))}
                </ul>
              </div>
            )}

            {improvements.length > 0 && (
              <details className="group border border-line bg-surface">
                <summary className="flex min-h-11 cursor-pointer items-center px-3 font-medium">
                  {t.plural(
                    improvements.length,
                    "Optional: {count} wording suggestion",
                    "Optional: {count} wording suggestions",
                  )}
                </summary>
                <ul className="flex flex-col gap-2 border-t border-line p-3">
                  {improvements.map((c) => (
                    <ChangeRow
                      key={c.id}
                      change={c}
                      onUse={() => accept([c])}
                      onKeep={() => resolve(c.id)}
                    />
                  ))}
                </ul>
              </details>
            )}

            {plan.notes.map((note) => (
              <p key={note} className="text-ink-soft">
                {note}
              </p>
            ))}

            {plan.filled.length === 0 && corrections.length === 0 && improvements.length === 0 && (
              <p className="text-ink-soft">
                {t("Everything matches your photos. Nothing to change.")}
              </p>
            )}
          </>
        )}
      </div>

      {photos > 0 && (
        <button
          type="button"
          onClick={() => void run()}
          disabled={pending || uploading}
          aria-busy={pending || undefined}
          className={AI_BUTTON}
        >
          {pending ? <Spinner /> : <span aria-hidden="true">✦</span>}
          {pending
            ? t("Analysing…")
            : uploading
              ? t("Waiting for uploads…")
              : plan
                ? t("Analyse again with my latest details")
                : t("Fill in from my photos")}
        </button>
      )}
    </section>
  );
}

/** One suggested change: what's there now, what the AI proposes and why. */
function ChangeRow({
  change,
  onUse,
  onKeep,
}: {
  change: AiChange;
  onUse: () => void;
  onKeep: () => void;
}) {
  const t = useT();
  return (
    <li className="flex flex-col gap-2 border border-line bg-surface p-3">
      <p className="font-medium">{change.label}</p>
      {change.note && <p className="text-ink-soft">{change.note}</p>}
      <dl className="grid gap-1 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
        {change.current && (
          <>
            <dt className="text-ink-subtle">{t("You entered")}</dt>
            <dd className="whitespace-pre-line text-ink-soft line-through decoration-line">
              {change.current}
            </dd>
          </>
        )}
        <dt className="text-ink-subtle">{t("AI suggests")}</dt>
        <dd className="whitespace-pre-line text-ink">{change.proposed}</dd>
      </dl>
      <div className="flex flex-wrap gap-x-4">
        <button
          type="button"
          onClick={onUse}
          className="min-h-11 font-medium text-brand underline underline-offset-4"
        >
          {t("Use this")}
          <span className="sr-only">: {change.label}</span>
        </button>
        <button type="button" onClick={onKeep} className="min-h-11 underline underline-offset-4">
          {t("Keep mine")}
          <span className="sr-only">: {change.label}</span>
        </button>
      </div>
    </li>
  );
}
