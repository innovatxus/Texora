import { percentOff } from "@/lib/format/money";
import { createTranslator, type Translator } from "@/i18n/translate";

/** Labels default to English; cards pass their translator. */
const ENGLISH = createTranslator("en", {});

export type BadgeTone = "neutral" | "muted" | "inverse" | "sale" | "success" | "warning";

/** The single badge a card shows: the first by priority (sale → final sale → … → new). */
export function primaryBadge(
  badges: readonly string[],
  price: number,
  compareAtPrice?: number,
  t: Translator = ENGLISH,
): { label: string; tone: BadgeTone } | null {
  const first = badges[0];
  switch (first) {
    case "sale": {
      const pct = compareAtPrice ? percentOff(price, compareAtPrice) : 0;
      return { label: pct > 0 ? t("Sale −{pct}%", { pct }) : t("Sale"), tone: "sale" };
    }
    case "final_sale":
      return { label: t("Final sale"), tone: "sale" };
    case "low_stock":
      return { label: t("Low stock"), tone: "warning" };
    case "back_in_stock":
      return { label: t("Back in stock"), tone: "success" };
    case "online_exclusive":
      return { label: t("Online exclusive"), tone: "inverse" };
    case "new":
      return { label: t("New"), tone: "neutral" };
    default:
      return null;
  }
}
