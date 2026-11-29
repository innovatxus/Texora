import { ALL_DENIED, ALL_GRANTED } from "@/lib/consent";
import { newConsentRecord } from "@/lib/storage/consent-record";
import { consentDefaultsScript, consentModeState } from "./consent-mode";

const record = (choices: Partial<typeof ALL_DENIED>) =>
  newConsentRecord({ ...ALL_DENIED, ...choices }, { now: 1 });

const asArray = (entry: unknown) => Array.from(entry as ArrayLike<unknown>);

describe("Google Consent Mode v2", () => {
  it("denies everything but security storage before a choice is made", () => {
    expect(consentModeState(null)).toEqual({
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
      functionality_storage: "denied",
      personalization_storage: "denied",
      security_storage: "granted",
    });
  });

  it("grants analytics storage only for analytics consent", () => {
    const state = consentModeState(record({ analytics: true }));
    expect(state.analytics_storage).toBe("granted");
    expect(state.ad_storage).toBe("denied");
    expect(state.ad_user_data).toBe("denied");
    expect(state.ad_personalization).toBe("denied");
  });

  it("ties all three ads signals to marketing consent", () => {
    const state = consentModeState(record({ marketing: true }));
    expect(state.ad_storage).toBe("granted");
    expect(state.ad_user_data).toBe("granted");
    expect(state.ad_personalization).toBe("granted");
    expect(state.analytics_storage).toBe("denied");
  });

  it("grants everything on Accept all", () => {
    expect(Object.values(consentModeState(record(ALL_GRANTED)))).not.toContain("denied");
  });

  it("the inline script queues the denied defaults, without leaking globals", () => {
    delete window.gtag;
    window.dataLayer = [{ event: "earlier" }];
    // What the browser runs from the root layout's inline <script>.
    window.eval(consentDefaultsScript());
    const calls = (window.dataLayer ?? []).slice(1).map(asArray);
    expect(calls[0]).toEqual([
      "consent",
      "default",
      { ...consentModeState(null), wait_for_update: 500 },
    ]);
    expect(calls).toContainEqual(["set", "ads_data_redaction", true]);
    expect(calls).toContainEqual(["set", "url_passthrough", false]);
    expect("g" in window).toBe(false);
  });
});
