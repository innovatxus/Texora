"use client";

import type { ReactNode } from "react";
import { PriceDisplay } from "@/components/commerce/PriceDisplay";
import { ProductImage } from "@/components/commerce/ProductImage";
import { CarouselTrack } from "@/components/editorial/CarouselTrack";
import { clearHistory } from "@/lib/history/client";
import { useRecentlyViewedStore } from "@/stores/recentlyViewed";
import { Link as NextLink, useT } from "@/i18n/client";

/**
 * "Recently viewed" from this browser (or the signed-in account), excluding
 * the product on screen, with a way to clear it. Renders nothing when there's
 * no history (or no personalisation consent): the page's other rows stand.
 */
export function RecentlyViewed({
  excludeId,
  heading = "Recently viewed",
  intro,
}: {
  excludeId?: string;
  heading?: string;
  /** Shown under the heading, e.g. links back to recent searches. */
  intro?: ReactNode;
}) {
  const t = useT();
  const items = useRecentlyViewedStore((s) => s.items).filter((i) => i.productId !== excludeId);
  if (items.length === 0 && !intro) return null;
  return (
    <section className="container-page section-y" aria-labelledby="recently-viewed">
      <div className="flex items-end justify-between gap-4">
        <h2 id="recently-viewed" className="font-display text-3xl">
          {heading}
        </h2>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => void clearHistory("product")}
            className="shrink-0 text-label underline-offset-4 hover:underline"
          >
            {t("Clear history")}
          </button>
        )}
      </div>
      {intro && <div className="mt-3">{intro}</div>}
      {items.length > 0 && (
        <div className="mt-8">
          <CarouselTrack label={heading}>
            {items.map((item) => (
              <li
                key={item.productId}
                className="w-[40vw] shrink-0 snap-start sm:w-[24vw] lg:w-[calc((100%-5rem)/6)]"
              >
                <NextLink href={`/product/${item.slug}`} className="group block">
                  <span className="relative block aspect-3/4">
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="(min-width: 1024px) 16vw, 40vw"
                    />
                  </span>
                  <span className="mt-2 block truncate text-sm group-hover:underline">
                    {item.name}
                  </span>
                  <PriceDisplay
                    size="sm"
                    price={item.price}
                    compareAtPrice={item.compareAtPrice}
                    showPercent={false}
                  />
                </NextLink>
              </li>
            ))}
          </CarouselTrack>
        </div>
      )}
    </section>
  );
}
