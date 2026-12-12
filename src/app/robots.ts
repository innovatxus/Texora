import type { MetadataRoute } from "next";
import { serverEnv } from "@/lib/env/server";
import { privatePaths } from "@/lib/seo/robots-paths";
import { siteUrl } from "@/lib/site-url";

/** Test deployments block every crawler; production keeps private areas out of search. */
export default function robots(): MetadataRoute.Robots {
  if (serverEnv.STAGING) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: privatePaths() },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
