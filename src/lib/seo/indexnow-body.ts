import { localizePath } from "@/i18n/config";

/**
 * The public IndexNow key: search engines fetch /{key}.txt (in /public) to
 * check the site owns it.
 */
export const INDEXNOW_KEY = "0f8988711cd659576e793f655959e0db";

/** The request body for some site paths on `origin`: each in English and Arabic. */
export function indexNowBody(origin: string, paths: readonly string[]) {
  const url = (path: string) => new URL(path, origin).toString();
  const urls = [...new Set(paths.flatMap((p) => [url(p), url(localizePath(p, "ar"))]))];
  return {
    host: new URL(origin).host,
    key: INDEXNOW_KEY,
    keyLocation: url(`/${INDEXNOW_KEY}.txt`),
    urlList: urls.slice(0, 10_000),
  };
}
