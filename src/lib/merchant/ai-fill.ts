/**
 * Turns an AI product analysis into editor changes. Pure, so the rules are
 * unit tested:
 *
 * - Empty fields are filled straight away ("filled"); the merchant can undo.
 * - Where the photos contradict what the merchant entered (a wrong sleeve
 *   length, a colour that's clearly another shade, the wrong category), the
 *   AI's value is offered as a correction ("corrections"), never applied
 *   silently.
 * - Rewrites of text the merchant already wrote are optional polish
 *   ("improvements").
 * - Search keywords are always the AI's.
 */
import { productConfigFor } from "@/config/product-attributes";
import { departmentLabel } from "@/config/departments";
import { formatComposition } from "@/config/product-attributes";
import type { ProductAnalysis } from "@/lib/ai/product-analysis";
import type { ProductDraftData } from "@/lib/validation/merchant";

export interface AiChange {
  /** Stable id: "name", "attr:sleeve", "colour:navy"… */
  id: string;
  /** What the merchant sees: "Product name", "Sleeve", "Colour (navy)". */
  label: string;
  /** The value now, for display ("" when empty). */
  current: string;
  /** The AI's value, for display. */
  proposed: string;
  /** Why it's suggested, when the photos contradict the details. */
  note?: string;
  /** Applies the change to the latest draft. */
  patch: (current: ProductDraftData) => Partial<ProductDraftData>;
}

export interface AiFillPlan {
  filled: AiChange[];
  corrections: AiChange[];
  improvements: AiChange[];
  /** Conflicts the AI noted that don't map to one field. */
  notes: string[];
}

const same = (a: string, b: string) =>
  a.trim().toLowerCase().replace(/\s+/g, " ") === b.trim().toLowerCase().replace(/\s+/g, " ");
const show = (v: string | readonly string[] | undefined) =>
  Array.isArray(v) ? v.join(", ") : ((v as string | undefined) ?? "");

/** Which field a conflict is about: "name", "description", "category", "colour", "fitNotes" or "attr:<key>". */
export function conflictField(field: string, categoryKey: string): string | null {
  const f = field.trim().toLowerCase();
  if (/colou?r/.test(f)) return "colour";
  if (/categor/.test(f)) return "category";
  if (/fit/.test(f)) return "fitNotes";
  if (/descri/.test(f)) return "description";
  if (/highlight/.test(f)) return "highlights";
  if (/name|title/.test(f)) return "name";
  const attribute = productConfigFor(categoryKey)?.attributes.find(
    (a) => a.key === f || a.label.toLowerCase() === f || f.includes(a.label.toLowerCase()),
  );
  return attribute ? `attr:${attribute.key}` : null;
}

/** How to change the category (the editor's own rule: sizes and attributes follow it). */
export type CategoryChange = (current: ProductDraftData, key: string) => Partial<ProductDraftData>;

export function planAiFill(
  data: ProductDraftData,
  analysis: ProductAnalysis,
  categoryChange: CategoryChange,
): AiFillPlan {
  const plan: AiFillPlan = { filled: [], corrections: [], improvements: [], notes: [] };
  const conflicts = new Map<string, string>();
  for (const c of analysis.conflicts) {
    const key = conflictField(c.field, analysis.categoryKey ?? data.categoryKey);
    if (key && !conflicts.has(key)) conflicts.set(key, c.note);
    else if (!key) plan.notes.push(c.note);
  }
  /** Empty → filled; contradicted → correction; otherwise → improvement (if offered). */
  const place = (change: AiChange, empty: boolean, polish = true) => {
    const note = conflicts.get(change.id);
    if (empty) plan.filled.push(change);
    else if (note) plan.corrections.push({ ...change, note });
    else if (polish) plan.improvements.push(change);
  };

  // Category: and with it the attributes, which belong to a category.
  const chosen = productConfigFor(data.categoryKey) ? data.categoryKey : "";
  const aiCategory = analysis.categoryKey;
  if (aiCategory && aiCategory !== chosen) {
    const label = productConfigFor(aiCategory)?.label ?? aiCategory;
    const change: AiChange = {
      id: "category",
      label: Object.keys(analysis.attributes).length ? "Category and attributes" : "Category",
      current: chosen ? (productConfigFor(chosen)?.label ?? chosen) : "",
      proposed: `${departmentLabel(aiCategory.split("/")[0] ?? "")} · ${label}`,
      patch: (current) => ({
        ...categoryChange(current, aiCategory),
        attributes: { ...analysis.attributes },
      }),
    };
    if (!chosen) plan.filled.push(change);
    else
      plan.corrections.push({
        ...change,
        note:
          conflicts.get("category") ??
          "The photos look like a different category. Changing it resets the sizes and attributes.",
      });
  } else {
    const config = productConfigFor(chosen);
    for (const [key, value] of Object.entries(analysis.attributes)) {
      const def = config?.attributes.find((a) => a.key === key);
      if (!def) continue;
      const now = data.attributes[key];
      const empty = now === undefined || (Array.isArray(now) ? now.length === 0 : now === "");
      if (!empty && show(now) === show(value)) continue;
      const change: AiChange = {
        id: `attr:${key}`,
        label: def.label,
        current: show(now),
        proposed: show(value),
        patch: (current) => ({ attributes: { ...current.attributes, [key]: value } }),
      };
      // Attributes are facts: a different value is always worth a look.
      if (empty) plan.filled.push(change);
      else
        plan.corrections.push({
          ...change,
          note: conflicts.get(change.id) ?? `The photos suggest ${show(value)}.`,
        });
    }
  }

  // Text.
  const text = (
    id: "name" | "description" | "fitNotes",
    label: string,
    now: string,
    proposed: string,
    patch: AiChange["patch"],
  ) => {
    if (!proposed || same(now, proposed)) return;
    place({ id, label, current: now, proposed, patch }, !now.trim());
  };
  text("name", "Product name", data.name, analysis.name, () => ({ name: analysis.name }));
  text("description", "Description", data.description, analysis.description, () => ({
    description: analysis.description,
  }));
  text("fitNotes", "Fit notes", data.details.fitNotes, analysis.fitNotes, (current) => ({
    details: { ...current.details, fitNotes: analysis.fitNotes },
  }));

  const highlights = data.highlights.filter((h) => h.trim());
  if (
    analysis.highlights.length > 0 &&
    !same(highlights.join("|"), analysis.highlights.join("|"))
  ) {
    place(
      {
        id: "highlights",
        label: "Highlights",
        current: highlights.join(" · "),
        proposed: analysis.highlights.join(" · "),
        patch: () => ({ highlights: [...analysis.highlights] }),
      },
      highlights.length === 0,
    );
  }

  // Colours: a name is filled when missing; a different shade family is a correction.
  for (const colour of analysis.colours) {
    const now = data.colors.find((c) => c.code === colour.code);
    if (!now || same(now.name, colour.name)) continue;
    const patch: AiChange["patch"] = (current) => ({
      colors: current.colors.map((c) =>
        c.code === colour.code
          ? { ...c, name: colour.name, family: colour.family, swatch: colour.swatch }
          : c,
      ),
    });
    const change: AiChange = {
      id: `colour:${colour.code}`,
      label: data.colors.length > 1 ? `Colour (${now.name || colour.code})` : "Colour",
      current: now.name,
      proposed: colour.name,
      patch,
    };
    if (!now.name.trim()) plan.filled.push(change);
    else if (now.family !== colour.family)
      plan.corrections.push({
        ...change,
        note: conflicts.get("colour") ?? `The photos show ${colour.name.toLowerCase()}.`,
      });
  }

  // Fabric and care: only ever from a label the AI could read.
  if (analysis.composition.length > 0) {
    const proposed = formatComposition(analysis.composition);
    const now = data.composition.length ? formatComposition(data.composition) : "";
    if (!same(now, proposed)) {
      const change: AiChange = {
        id: "composition",
        label: "Fabric",
        current: now,
        proposed,
        patch: () => ({ composition: analysis.composition.map((r) => ({ ...r })) }),
      };
      if (!now) plan.filled.push(change);
      else
        plan.corrections.push({ ...change, note: "This is what the label in your photos says." });
    }
  }
  // No label: the AI's reading of the fabric, for the merchant to confirm.
  const guess = analysis.fabricGuess;
  const [likely, ...others] = guess?.materials ?? [];
  if (guess && likely && data.composition.length === 0) {
    plan.corrections.push({
      id: "composition",
      label: "Fabric",
      current: "",
      proposed: formatComposition([{ material: likely, percent: 100 }]),
      note: [
        guess.note,
        others.length ? `It could also be ${others.join(" or ")}.` : "",
        "Check the label before you use this, and adjust the percentages if it's a blend.",
      ]
        .filter(Boolean)
        .join(" "),
      patch: () => ({ composition: [{ material: likely, percent: 100 }] }),
    });
  }

  const care = data.details.care.filter((l) => l.trim());
  if (analysis.care.length > 0 && !same(care.join("|"), analysis.care.join("|"))) {
    const change: AiChange = {
      id: "care",
      label: "Care",
      current: care.join(" · "),
      proposed: analysis.care.join(" · "),
      patch: (current) => ({ details: { ...current.details, care: [...analysis.care] } }),
    };
    if (care.length === 0) plan.filled.push(change);
    else plan.improvements.push({ ...change, note: "From the care label in your photos." });
  }

  // Alt text for photos the merchant hasn't confirmed yet.
  const alts = Object.entries(analysis.alts).filter(([mediaId]) =>
    data.colors.some((c) => c.images.some((i) => i.mediaId === mediaId && !i.altConfirmed)),
  );
  if (alts.length > 0) {
    const byId = new Map(alts);
    plan.filled.push({
      id: "alts",
      label: alts.length === 1 ? "Photo description" : `${alts.length} photo descriptions`,
      current: "",
      proposed: alts.map(([, alt]) => alt).join(" · "),
      patch: (current) => ({
        colors: current.colors.map((c) => ({
          ...c,
          images: c.images.map((i) =>
            byId.has(i.mediaId) && !i.altConfirmed
              ? { ...i, alt: byId.get(i.mediaId) ?? i.alt }
              : i,
          ),
        })),
      }),
    });
  }

  // Search details.
  const seo = analysis.seo;
  if (seo.title || seo.description) {
    const empty = !data.seo.title && !data.seo.description;
    const changed =
      !same(data.seo.title, seo.title) || !same(data.seo.description, seo.description);
    if (changed)
      place(
        {
          id: "seo",
          label: "Search title and description",
          current: [data.seo.title, data.seo.description].filter(Boolean).join(" — "),
          proposed: [seo.title, seo.description].filter(Boolean).join(" — "),
          patch: (current) => ({
            seo: {
              title: seo.title || current.seo.title,
              description: seo.description || current.seo.description,
            },
          }),
        },
        empty,
      );
  }
  if (analysis.keywords.length > 0) {
    plan.filled.push({
      id: "keywords",
      label: "Search keywords",
      current: data.searchKeywords.join(", "),
      proposed: analysis.keywords.join(", "),
      patch: () => ({ searchKeywords: [...analysis.keywords] }),
    });
  }

  return plan;
}

/** Applies changes in order, each seeing the result of the one before. */
export function applyChanges(
  data: ProductDraftData,
  changes: readonly AiChange[],
): Partial<ProductDraftData> {
  let next = data;
  for (const change of changes) next = { ...next, ...change.patch(next) };
  const out: Partial<ProductDraftData> = {};
  for (const key of Object.keys(next) as Array<keyof ProductDraftData>) {
    if (next[key] !== data[key]) (out as Record<string, unknown>)[key] = next[key];
  }
  return out;
}

/** The values a set of changes will replace, to undo them later. */
export function snapshotFor(
  data: ProductDraftData,
  changes: readonly AiChange[],
): Partial<ProductDraftData> {
  const touched = applyChanges(data, changes);
  const out: Partial<ProductDraftData> = {};
  for (const key of Object.keys(touched) as Array<keyof ProductDraftData>) {
    (out as Record<string, unknown>)[key] = data[key];
  }
  return out;
}
