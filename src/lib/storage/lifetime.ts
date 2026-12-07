import { createTranslator, type Translator } from "@/i18n/translate";

const DAY = 60 * 60 * 24;

/** English unless a page passes its translator. */
const ENGLISH = createTranslator("en", {});

/** A registry lifetime in plain words: "5 days", "6 months", "12 months", "2 years". */
export function describeLifetime(seconds: number | null, t: Translator = ENGLISH): string {
  if (seconds === null) return t("Until you close the tab or browser");
  const days = Math.round(seconds / DAY);
  if (days < 1) return t("Less than a day");
  if (days > 365 && days % 365 === 0) return t.plural(days / 365, "{count} year", "{count} years");
  if (days % 30 === 0 || days === 365) {
    const months = days === 365 ? 12 : days / 30;
    return t.plural(months, "{count} month", "{count} months");
  }
  return t.plural(days, "{count} day", "{count} days");
}
