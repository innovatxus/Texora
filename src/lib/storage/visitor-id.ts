import { CONSENT_ID_PATTERN, isGranted, parseConsent } from "./consent-record";
import { COOKIES } from "./registry";

/** What the proxy should do with the anonymous visitor id on this response. */
export type VisitorIdChange = { type: "set"; value: string } | { type: "clear" } | null;

interface RequestCookies {
  get(name: string): { value: string } | undefined;
}

/**
 * The anonymous visitor id (`tx_vid`) exists only while personalisation is
 * allowed: created on the first request after consent, removed on the first
 * request after it is withdrawn. It is a random UUID and nothing else; a
 * malformed value is replaced. Pure, so the proxy stays fast and it is tested.
 */
export function visitorIdChange(
  cookies: RequestCookies,
  newId: () => string = () => crypto.randomUUID(),
): VisitorIdChange {
  const current = cookies.get(COOKIES.visitorId.name)?.value;
  const consent = parseConsent(cookies.get(COOKIES.consent.name)?.value);
  if (!isGranted(consent, "personalization"))
    return current === undefined ? null : { type: "clear" };
  if (current !== undefined && CONSENT_ID_PATTERN.test(current)) return null;
  return { type: "set", value: newId() };
}
