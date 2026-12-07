import type { Product } from "@/lib/validation/catalog";

/**
 * On sale now: live, or scheduled with its publish time passed (the nightly
 * job then marks it live; shoppers don't wait for it).
 */
export function isOnSaleNow(product: Pick<Product, "status" | "publishAt">, now = Date.now()) {
  return (
    product.status === "live" ||
    (product.status === "scheduled" &&
      product.publishAt !== undefined &&
      product.publishAt.getTime() <= now)
  );
}
