import "server-only";
import { after } from "next/server";
import { serverEnv } from "@/lib/env/server";
import { logger } from "@/lib/observability/logger";
import { siteUrl } from "@/lib/site-url";
import { indexNowBody } from "./indexnow-body";

/**
 * IndexNow (indexnow.org): tells Bing, Yandex, Seznam, Naver and other
 * participating search engines the moment a page is added, changed or
 * removed, instead of waiting for them to re-crawl the sitemap. Google
 * reads the sitemap, which already updates when products change.
 *
 * The key is public by design: search engines fetch /{key}.txt to check
 * the site owns it.
 */
const ENDPOINT = "https://api.indexnow.org/indexnow";

/** Only the real shop announces pages: not previews, staging or local builds. */
function enabled(): boolean {
  return process.env.VERCEL_ENV === "production" && !serverEnv.STAGING;
}

async function submit(paths: readonly string[]): Promise<void> {
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(indexNowBody(siteUrl("/"), paths)),
      signal: AbortSignal.timeout(5_000),
    });
    // 200 and 202 are both accepted; anything else is logged, never shown to the merchant.
    if (!response.ok) logger.warn("indexnow.rejected", { status: response.status });
  } catch (error) {
    logger.warn("indexnow.failed", { error });
  }
}

/**
 * Announces changed pages after the response is sent, so publishing never
 * waits on search engines. Outside a request (scripts) it sends right away.
 */
export function announcePages(paths: readonly string[]): void {
  if (paths.length === 0 || !enabled()) return;
  try {
    after(() => submit(paths));
  } catch {
    void submit(paths);
  }
}
