import {
  ALL_DENIED,
  ALL_GRANTED,
  isGranted,
  parseConsent,
  readConsentCookie,
  serializeConsent,
} from "./consent";

describe("consent cookie", () => {
  it("round-trips choices with the version, time and necessary flag", () => {
    const value = serializeConsent({ ...ALL_DENIED, analytics: true }, 1000);
    const parsed = parseConsent(value);
    expect(parsed?.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(parsed).toEqual({
      id: parsed?.id,
      v: 2,
      timestamp: 1000,
      necessary: true,
      functional: false,
      personalization: false,
      analytics: true,
      marketing: false,
    });
  });

  it("reads the consent cookie from a cookie header", () => {
    const header = `a=1; tx_consent=${serializeConsent({ ...ALL_DENIED, marketing: true }, 5)}; b=2`;
    expect(readConsentCookie(header)).toMatchObject({ analytics: false, marketing: true });
  });

  it("accepts the decoded value Next.js hands the server", () => {
    const value = decodeURIComponent(serializeConsent(ALL_GRANTED, 5));
    expect(parseConsent(value)?.personalization).toBe(true);
  });

  it("treats missing, malformed or old-version values as no decision", () => {
    expect(parseConsent(undefined)).toBeNull();
    expect(parseConsent("not json")).toBeNull();
    // Version 1 had only analytics and marketing: everyone is asked again.
    expect(
      parseConsent(
        encodeURIComponent(
          JSON.stringify({ version: 1, analytics: true, marketing: true, decidedAt: 1 }),
        ),
      ),
    ).toBeNull();
    expect(
      parseConsent(
        encodeURIComponent(
          JSON.stringify({
            ...JSON.parse(decodeURIComponent(serializeConsent(ALL_DENIED))),
            analytics: "yes",
          }),
        ),
      ),
    ).toBeNull();
  });

  it("grants necessary always and other categories only once chosen", () => {
    expect(isGranted(null, "necessary")).toBe(true);
    expect(isGranted(null, "functional")).toBe(false);
    const record = parseConsent(serializeConsent({ ...ALL_DENIED, functional: true }));
    expect(isGranted(record, "functional")).toBe(true);
    expect(isGranted(record, "personalization")).toBe(false);
  });
});
