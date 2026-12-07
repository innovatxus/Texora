import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";
import { VisuallyHidden } from "./VisuallyHidden";
import { Link as NextLink, T } from "@/i18n/client";

/** Link styles: inline (underlined), quiet and inverse. */
export const linkVariants = cva("transition-colors duration-fast ease-atelier", {
  variants: {
    variant: {
      /** Links inside running text. */
      inline:
        "text-ink underline decoration-1 underline-offset-4 transition-colors hover:text-brand",
      /** Lists of links (footer, account menus): underline on hover only. */
      quiet: "link-sweep text-ink-soft",
      /** Primary navigation labels. */
      nav: "link-sweep text-label text-ink",
    },
  },
  defaultVariants: { variant: "inline" },
});

export interface LinkProps
  extends ComponentProps<typeof NextLink>, VariantProps<typeof linkVariants> {
  /** Open in a new tab. Defaults to true for absolute http(s) URLs. */
  external?: boolean;
}

function isAbsoluteUrl(href: LinkProps["href"]): boolean {
  return typeof href === "string" && /^https?:\/\//.test(href);
}

/** Link that uses client navigation for internal URLs and opens external ones in a new tab. */
export function Link({ variant, external, className, children, ...props }: LinkProps) {
  const opensNewTab = external ?? isAbsoluteUrl(props.href);
  return (
    <NextLink
      className={cn(linkVariants({ variant }), className)}
      {...(opensNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...props}
    >
      {children}
      {opensNewTab && (
        <VisuallyHidden>
          {" "}
          <T>{"(opens in a new tab)"}</T>
        </VisuallyHidden>
      )}
    </NextLink>
  );
}
