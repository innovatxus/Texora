import { brand } from "@/config/brand";
import { cn } from "@/lib/utils/cn";
import { Link as NextLink, T } from "@/i18n/client";

/** Self-drawn wordmark: the display serif, widely tracked. */
export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <NextLink
      href="/"
      aria-label={`${brand.name} home`}
      className={cn(
        "inline-flex items-center font-display leading-none tracking-[0.28em] text-brand uppercase transition-[font-size] duration-base ease-atelier",
        compact ? "text-xl" : "text-2xl",
        className,
      )}
    >
      {brand.name}
    </NextLink>
  );
}

/** Keyboard skip link to the main content, visible on focus. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only z-[60] bg-ink px-4 py-3 text-label text-surface focus:not-sr-only focus:fixed focus:start-2 focus:top-2"
    >
      <T>{"Skip to content"}</T>
    </a>
  );
}
