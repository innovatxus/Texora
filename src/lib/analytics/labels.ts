import "server-only";
import { governorateName } from "@/config/locale";
import type { Locale } from "@/i18n/config";
import type { Translator } from "@/i18n/translate";
import { getDepartmentCategories, getListingIndex } from "@/lib/catalog/queries";
import { DEPARTMENTS } from "@/lib/validation/common";
import { RETURN_REASONS } from "@/lib/returns/policy";

const DEPARTMENT_NAMES: Record<string, string> = { women: "Women", men: "Men" };

/** Names for what analytics groups by, in the reader's language. */
export async function analyticsLabels(locale: Locale, t: Translator) {
  const [departments, listing] = await Promise.all([
    Promise.all(DEPARTMENTS.map((d) => getDepartmentCategories(d, locale))),
    getListingIndex(locale),
  ]);
  const categories = new Map<string, string>();
  for (const [i, dept] of DEPARTMENTS.entries()) {
    const list = departments[i] ?? [];
    categories.set(dept, t(DEPARTMENT_NAMES[dept] ?? dept));
    for (const c of list)
      categories.set(c.path.join("/"), `${t(DEPARTMENT_NAMES[dept] ?? dept)} › ${c.name}`);
  }
  const products = new Map(listing.map((p) => [p.id, p.name]));
  const reasons = new Map<string, string>(RETURN_REASONS.map((r) => [r.value, r.label]));
  return {
    category: (key: string) => (key ? (categories.get(key) ?? key) : t("Other")),
    /** The product's current name in this language, else its name when sold. */
    product: (id: string, soldAs: string) => products.get(id) ?? soldAs,
    region: (code: string) => (code ? t(governorateName(code)) : t("Other")),
    color: (name: string) => t(name),
    reason: (value: string) => t(reasons.get(value) ?? value),
  };
}
