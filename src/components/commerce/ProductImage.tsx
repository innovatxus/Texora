import Image, { type ImageProps } from "next/image";
import { skipOptimizer } from "@/lib/media/optimizer";
import { cn } from "@/lib/utils/cn";

export interface ProductImageProps extends Omit<ImageProps, "alt"> {
  alt: string;
}

/**
 * Product and editorial imagery. Sharp corners, muted placeholder colour while
 * loading. Merchant photos (already processed on upload) and SVG placeholders
 * skip the optimiser.
 */
export function ProductImage({ src, alt, className, ...props }: ProductImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      unoptimized={skipOptimizer(src)}
      className={cn("rounded-none bg-surface-muted object-cover", className)}
      {...props}
    />
  );
}
