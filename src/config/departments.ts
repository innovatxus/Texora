/**
 * The shop's departments as shoppers read them, and the Accessories section,
 * which gathers the women's and men's accessory categories on one page.
 */
import type { Department } from "@/lib/validation/common";

/** Department names (English; `t()` translates them). */
export const DEPARTMENT_LABELS: Readonly<Record<Department, string>> = {
  women: "Women",
  men: "Men",
  cosmetics: "Cosmetics",
};

/** A department's name, or the key itself for an unknown one. */
export function departmentLabel(department: string): string {
  return DEPARTMENT_LABELS[department as Department] ?? department;
}

/**
 * The words before a category name ("Women's dresses"). Cosmetics
 * categories stand on their own ("Skincare"), so they have none.
 */
export function departmentPossessive(department: string): string {
  if (department === "men") return "Men's";
  if (department === "women") return "Women's";
  return "";
}

/** "Women's dresses", "Men's shirts", "Skincare". */
export function categoryTitle(department: string, name: string): string {
  const who = departmentPossessive(department);
  return who ? `${who} ${name.toLowerCase()}` : name;
}

/** The Accessories section: these women's and men's categories, on one page. */
export const ACCESSORY_CATEGORY_SLUGS: readonly string[] = [
  "bags",
  "accessories",
  "jewellery-watches",
  "watches-jewellery",
];

/** True when a product's category path belongs in the Accessories section. */
export function isAccessoryPath(path: readonly string[]): boolean {
  return (
    (path[0] === "women" || path[0] === "men") && ACCESSORY_CATEGORY_SLUGS.includes(path[1] ?? "")
  );
}
