/** Private areas: sign-in, accounts, checkout, the back office and the merchant portal. */
const PRIVATE = [
  "/admin",
  "/merchant",
  "/account",
  "/api",
  "/auth",
  "/bag",
  "/checkout",
  "/order-confirmation",
  "/orders",
  "/notifications",
  "/access-denied",
  "/page-not-found",
  "/styleguide",
];

/**
 * robots.txt Disallow rules: each private area as "/x$" and "/x/" rather
 * than the prefix "/x", which would also block public pages that start the
 * same way ("/merchant" would hide "/merchants", the Sell on Texora page).
 * Arabic paths (/ar/…) too.
 */
export function privatePaths(): string[] {
  return ["", "/ar"].flatMap((lang) => PRIVATE.flatMap((p) => [`${lang}${p}$`, `${lang}${p}/`]));
}

/** Whether a robots.txt rule matches a path, as Google reads them ("$" ends, "*" any). */
export function robotsRuleMatches(rule: string, path: string): boolean {
  const anchored = rule.endsWith("$");
  const body = (anchored ? rule.slice(0, -1) : rule)
    .split("*")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`).test(path);
}
