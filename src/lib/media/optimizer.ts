/**
 * Merchant photos are already resized and converted to WebP (1200×1600 at
 * most) when they're uploaded, so they're served as they are instead of
 * through the hosting image optimiser. That keeps every photo showing even
 * when the optimiser's monthly allowance runs out (it answers 402, and only
 * copies it made earlier keep working). SVGs never need it either.
 */
export function skipOptimizer(src: unknown): boolean {
  if (typeof src !== "string") return false;
  return src.startsWith("/media/m/") || src.endsWith(".svg");
}
