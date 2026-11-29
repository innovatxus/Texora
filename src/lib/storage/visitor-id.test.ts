import { ALL_DENIED, ALL_GRANTED, serializeConsent } from "@/lib/consent";
import { visitorIdChange } from "./visitor-id";

const ID = "3f2b8c1e-9a4d-4e7b-8c2f-1a2b3c4d5e6f";
const NEW_ID = "0d9c8b7a-6f5e-4d3c-9b2a-1f0e9d8c7b6a";

function jar(values: Record<string, string>) {
  return { get: (name: string) => (name in values ? { value: values[name] ?? "" } : undefined) };
}
const consent = (personalization: boolean) =>
  serializeConsent({ ...ALL_DENIED, personalization }, 1);

describe("anonymous visitor id", () => {
  it("is never created before the visitor chooses", () => {
    expect(visitorIdChange(jar({}), () => NEW_ID)).toBeNull();
  });

  it("is never created without personalisation consent", () => {
    expect(visitorIdChange(jar({ tx_consent: consent(false) }), () => NEW_ID)).toBeNull();
    const everythingElse = serializeConsent({ ...ALL_GRANTED, personalization: false }, 1);
    expect(visitorIdChange(jar({ tx_consent: everythingElse }), () => NEW_ID)).toBeNull();
  });

  it("is created once personalisation is allowed, then kept", () => {
    expect(visitorIdChange(jar({ tx_consent: consent(true) }), () => NEW_ID)).toEqual({
      type: "set",
      value: NEW_ID,
    });
    expect(visitorIdChange(jar({ tx_consent: consent(true), tx_vid: ID }))).toBeNull();
  });

  it("is removed when personalisation is withdrawn or consent is gone", () => {
    expect(visitorIdChange(jar({ tx_consent: consent(false), tx_vid: ID }))).toEqual({
      type: "clear",
    });
    expect(visitorIdChange(jar({ tx_vid: ID }))).toEqual({ type: "clear" });
  });

  it("replaces anything that isn't a random id", () => {
    expect(
      visitorIdChange(jar({ tx_consent: consent(true), tx_vid: "user@example.com" }), () => NEW_ID),
    ).toEqual({ type: "set", value: NEW_ID });
  });

  it("makes real random ids by default", () => {
    const change = visitorIdChange(jar({ tx_consent: consent(true) }));
    expect(change?.type === "set" && change.value).toMatch(/^[0-9a-f-]{36}$/);
  });
});
