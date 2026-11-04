/**
 * Ready-made care instructions for the product editor, grouped by step.
 * One choice per group: picking "Hand wash" replaces "Machine wash cold".
 */
export interface CareGroup {
  title: string;
  options: readonly string[];
}

export const CARE_GROUPS: readonly CareGroup[] = [
  {
    title: "Washing",
    options: [
      "Machine wash cold (30°C)",
      "Machine wash warm (40°C)",
      "Machine wash cold on gentle",
      "Hand wash cold",
      "Do not wash",
    ],
  },
  {
    title: "Bleach",
    options: ["Do not bleach", "Non-chlorine bleach only"],
  },
  {
    title: "Drying",
    options: ["Tumble dry low", "Do not tumble dry", "Line dry", "Dry flat", "Dry in the shade"],
  },
  {
    title: "Ironing",
    options: [
      "Iron on low heat",
      "Warm iron if needed",
      "Iron inside out",
      "Steam only",
      "Do not iron",
      "Do not iron print",
    ],
  },
  {
    title: "Dry cleaning",
    options: ["Dry clean only", "Dry clean if needed", "Do not dry clean"],
  },
  {
    title: "Other",
    options: [
      "Wash inside out",
      "Wash with similar colours",
      "Wash separately before first wear",
      "Reshape while damp",
      "Store folded",
      "Wipe clean with a damp cloth",
      "Keep away from water and perfume",
    ],
  },
];

/** Groups where only one choice makes sense (you can't hand wash and machine wash). */
const SINGLE_CHOICE = new Set(["Washing", "Bleach", "Dry cleaning"]);

/**
 * Toggles a ready-made line: off if it's there, otherwise on, replacing the
 * other choice of a one-choice group. Keeps the merchant's own lines; once
 * there are `max` lines, nothing more is added.
 */
export function toggleCareLine(care: readonly string[], line: string, max = 8): string[] {
  if (care.includes(line)) return care.filter((l) => l !== line);
  const group = CARE_GROUPS.find((g) => g.options.includes(line));
  const kept = care.filter(
    (l) => l.trim() && !(group && SINGLE_CHOICE.has(group.title) && group.options.includes(l)),
  );
  return kept.length >= max ? [...care] : [...kept, line];
}
