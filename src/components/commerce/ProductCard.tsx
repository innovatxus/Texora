"use client";

import { CURRENCY } from "@/config/locale";
import { useRef, useState } from "react";
import { Badge } from "@/components/primitives";
import { dollars, track } from "@/lib/analytics/events";
import { listingItem } from "@/lib/analytics/items";
import type { ListingProduct } from "@/lib/catalog/listing-types";
import { cn } from "@/lib/utils/cn";
import { useBagStore } from "@/stores/bag";
import { useUiStore } from "@/stores/ui";
import { primaryBadge } from "./badges";
import { PriceDisplay } from "./PriceDisplay";
import { ProductImage } from "./ProductImage";
import { Rating } from "./Rating";
import { WishlistButton } from "./WishlistButton";
import { Link as NextLink, useT } from "@/i18n/client";

const MAX_SWATCHES = 5;

export interface ProductCardProps {
  product: ListingProduct;
  /** Eager-load the first row's images (LCP). */
  priority?: boolean;
  sizes?: string;
  /** Hide quick add (e.g. in narrow carousels). */
  quickAdd?: boolean;
  /** Active colour-family filters: the card opens on the first matching colour. */
  preferColorFamilies?: readonly string[];
  /** The list it appears in, for analytics (e.g. "Women / Dresses"). */
  listName?: string;
  className?: string;
}

/** Product tile for listings: image, swatches, price, badge, quick add and wishlist. */
export function ProductCard({
  product,
  priority = false,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  quickAdd = true,
  preferColorFamilies = [],
  listName = "Product list",
  className,
}: ProductCardProps) {
  const t = useT();
  const [colorIndex, setColorIndex] = useState(() =>
    Math.max(
      0,
      product.colors.findIndex((c) => preferColorFamilies.includes(c.family)),
    ),
  );
  const [slide, setSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const addToBag = useBagStore((s) => s.add);
  const showAdded = useUiStore((s) => s.showAdded);

  const color = product.colors[colorIndex] ?? product.colors[0];
  if (!color) return null;

  const href = `/product/${product.slug}?color=${color.code}`;
  const badge = primaryBadge(product.badges, product.price, product.compareAtPrice, t);
  const slides = [color.image, ...(color.altImage ? [color.altImage] : [])];
  const extraColors = product.colors.length - MAX_SWATCHES;

  const onQuickAdd = (size: string, sku: string) => {
    addToBag({ sku, productId: product.id });
    track({
      name: "add_to_cart",
      params: {
        currency: CURRENCY,
        value: dollars(product.price),
        items: [listingItem(product, { variant: sku, quantity: 1 })],
      },
    });
    showAdded({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      colorName: color.name,
      size,
      image: color.image.url,
      price: product.price,
      ...(product.compareAtPrice ? { compareAtPrice: product.compareAtPrice } : {}),
    });
  };

  return (
    <article
      className={cn("group/card relative flex flex-col", className)}
      // Any link to the product counts as choosing it from the list.
      onClickCapture={(e) => {
        const link = (e.target as HTMLElement).closest("a");
        if (link?.getAttribute("href")?.startsWith("/product/")) {
          track({
            name: "select_item",
            params: { item_list_name: listName, items: [listingItem(product)] },
          });
        }
      }}
    >
      <div className="relative">
        {/* Touch: swipe between views. Hover devices: crossfade on hover. */}
        <div
          ref={trackRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            setSlide(Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth)));
          }}
          className={cn(
            "relative flex aspect-3/4 snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overflow-y-hidden bg-surface-muted [&::-webkit-scrollbar]:hidden",
            "[@media(hover:hover)]:overflow-hidden",
          )}
        >
          {slides.map((img, i) => (
            <NextLink
              key={img.url}
              href={href}
              tabIndex={i === 0 ? 0 : -1}
              aria-hidden={i === 0 ? undefined : true}
              aria-label={i === 0 ? product.name : undefined}
              className={cn(
                "relative block h-full w-full shrink-0 snap-start",
                i === 1 &&
                  "[@media(hover:hover)]:absolute [@media(hover:hover)]:inset-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:transition-opacity [@media(hover:hover)]:duration-base [@media(hover:hover)]:ease-atelier [@media(hover:hover)]:group-hover/card:opacity-100",
              )}
            >
              <ProductImage
                src={img.url}
                alt={i === 0 ? img.alt : ""}
                fill
                sizes={sizes}
                priority={priority && i === 0}
              />
            </NextLink>
          ))}
        </div>

        {slides.length > 1 && (
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1.5",
              "[@media(hover:hover)]:hidden",
            )}
          >
            {slides.map((img, i) => (
              <span
                key={img.url}
                className={cn("size-1.5 rounded-full", i === slide ? "bg-ink" : "bg-ink/30")}
              />
            ))}
          </div>
        )}

        {badge && (
          <Badge
            tone={badge.tone}
            className="pointer-events-none absolute start-2 top-2 max-w-[calc(100%-3.5rem)] whitespace-normal"
          >
            {t(badge.label)}
          </Badge>
        )}

        <WishlistButton
          productId={product.id}
          productName={product.name}
          color={color.code}
          price={product.price}
          className="absolute end-2 top-2 z-10"
        />

        {quickAdd && color.sizes.length > 0 && (
          <div
            className={cn(
              // Capped so it never covers the wishlist button on narrow cards.
              "absolute inset-x-2 bottom-2 hidden max-h-[calc(100%-4rem)] overflow-y-auto bg-surface/95 p-3",
              "[@media(hover:hover)]:group-focus-within/card:block [@media(hover:hover)]:group-hover/card:block",
            )}
          >
            <p className="text-label text-ink-soft">
              {t("Quick add · {name}", { name: color.name })}
            </p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {color.sizes.map((s) => (
                <li key={s.sku}>
                  <button
                    type="button"
                    disabled={!s.inStock}
                    onClick={() => onQuickAdd(s.size, s.sku)}
                    aria-label={t("Add {name}, {name2}, size {size} to bag{value4}", {
                      name: product.name,
                      name2: color.name,
                      size: s.size,
                      value4: s.inStock ? "" : ` ${t("(out of stock)")}`,
                    })}
                    className={cn(
                      "h-8 min-w-10 border px-2 text-xs tabular-nums transition-colors duration-fast",
                      s.inStock
                        ? "border-ink-subtle hover:border-brand hover:bg-brand hover:text-surface"
                        : "cursor-not-allowed border-line text-ink-subtle line-through",
                    )}
                  >
                    {s.size.replace("x", "×")}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {product.colors.length > 1 && (
        <ul
          aria-label={t("Colours for {name}", { name: product.name })}
          className="mt-3 flex items-center gap-1.5"
        >
          {product.colors.slice(0, MAX_SWATCHES).map((c, i) => (
            <li key={c.code}>
              <button
                type="button"
                aria-label={c.name}
                aria-pressed={i === colorIndex}
                onClick={() => setColorIndex(i)}
                onMouseEnter={() => setColorIndex(i)}
                onFocus={() => setColorIndex(i)}
                className={cn(
                  "flex size-6 items-center justify-center rounded-full border",
                  i === colorIndex ? "border-line-strong" : "border-transparent hover:border-brand",
                )}
              >
                <span
                  className="size-4 rounded-full border border-ink/15"
                  style={{ background: c.swatch }}
                />
              </button>
            </li>
          ))}
          {extraColors > 0 && (
            <li>
              <NextLink
                href={href}
                className="text-xs text-ink-subtle hover:text-brand"
                aria-label={t("{extraColors} more colours", { extraColors: extraColors })}
              >
                +{extraColors}
              </NextLink>
            </li>
          )}
        </ul>
      )}

      <h3 className="mt-2 text-sm">
        <NextLink href={href} className="link-sweep transition-colors">
          {product.name}
        </NextLink>
      </h3>
      <PriceDisplay
        size="sm"
        price={product.price}
        max={product.maxPrice}
        compareAtPrice={product.compareAtPrice}
        className="mt-1"
      />
      {product.ratingCount > 0 && (
        <Rating value={product.ratingAvg} count={product.ratingCount} className="mt-1.5" />
      )}
    </article>
  );
}
