import { act, render } from "@testing-library/react";
import { consentModeState } from "@/lib/analytics/consent-mode";
import { notifyBrowserStateChanged } from "@/lib/browser/storage";
import { ALL_DENIED, ALL_GRANTED, serializeConsent } from "@/lib/consent";
import { newConsentRecord, type ConsentChoices } from "@/lib/storage/consent-record";
import { ConsentScript } from "./ConsentScript";
import { GoogleTag } from "./GoogleTag";

// next/script would add a real <script>; record what it would load instead.
vi.mock("next/script", () => ({
  default: ({ src }: { src?: string }) => <span data-testid="script" data-src={src} />,
}));

const GTM = "https://www.googletagmanager.com/gtm.js?id=GTM-ABC1234";

function consent(choices: Partial<ConsentChoices> | null) {
  document.cookie =
    choices === null
      ? "tx_consent=; max-age=0"
      : `tx_consent=${encodeURIComponent(serializeConsent({ ...ALL_DENIED, ...choices }, 1))}`;
  act(() => notifyBrowserStateChanged());
}

const loaded = () =>
  Array.from(document.querySelectorAll("[data-testid=script]")).map((el) =>
    el.getAttribute("data-src"),
  );

/** dataLayer entries, with gtag's Arguments objects as arrays. */
const queued = () =>
  (window.dataLayer ?? []).map((entry) =>
    typeof entry === "object" && entry !== null && "length" in entry
      ? Array.from(entry as ArrayLike<unknown>)
      : entry,
  );
const isCall = (entry: unknown, kind: string): entry is unknown[] =>
  Array.isArray(entry) && entry[1] === kind;
const isGtmStart = (entry: unknown) =>
  typeof entry === "object" && entry !== null && (entry as { event?: unknown }).event === "gtm.js";

beforeEach(() => {
  consent(null);
  delete window.gtag;
  delete window.dataLayer;
});

describe("ConsentScript", () => {
  it("renders nothing until its category is allowed", () => {
    render(<ConsentScript id="x" category="analytics" src="https://example.test/a.js" />);
    expect(loaded()).toEqual([]);
    consent({ marketing: true });
    expect(loaded()).toEqual([]);
    consent({ analytics: true });
    expect(loaded()).toEqual(["https://example.test/a.js"]);
  });

  it("loads when any of several categories is allowed", () => {
    render(
      <ConsentScript
        id="x"
        category={["analytics", "marketing"]}
        src="https://example.test/a.js"
      />,
    );
    consent({ marketing: true });
    expect(loaded()).toEqual(["https://example.test/a.js"]);
  });
});

describe("Google Tag Manager", () => {
  it("requests nothing and queues nothing before consent", () => {
    render(<GoogleTag containerId="GTM-ABC1234" />);
    expect(loaded()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
  });

  it("stays off when only functional or personalisation are allowed", () => {
    render(<GoogleTag containerId="GTM-ABC1234" />);
    consent({ functional: true, personalization: true });
    expect(loaded()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
  });

  it("on consent: denied default, then the update, then GTM's start and its script", () => {
    render(<GoogleTag containerId="GTM-ABC1234" />);
    consent({ analytics: true });
    const entries = queued();
    expect(entries[0]).toEqual([
      "consent",
      "default",
      { ...consentModeState(null), wait_for_update: 500 },
    ]);
    const update = entries.findIndex((e) => isCall(e, "update"));
    const start = entries.findIndex(isGtmStart);
    const record = newConsentRecord({ ...ALL_DENIED, analytics: true }, { now: 1 });
    expect(entries[update]).toEqual(["consent", "update", consentModeState(record)]);
    expect(update).toBeGreaterThan(0);
    expect(start).toBeGreaterThan(update);
    expect(loaded()).toEqual([GTM]);
  });

  it("sends withdrawal as a denied update and starts GTM only once", () => {
    render(<GoogleTag containerId="GTM-ABC1234" />);
    consent(ALL_GRANTED);
    consent(ALL_DENIED);
    const entries = queued();
    expect(entries.filter((e) => isCall(e, "update")).at(-1)).toEqual([
      "consent",
      "update",
      consentModeState(null),
    ]);
    expect(entries.filter(isGtmStart)).toHaveLength(1);
  });

  it("uses the gtag the root layout defined", () => {
    const calls: unknown[][] = [];
    window.dataLayer = [];
    window.gtag = (...args: unknown[]) => void calls.push(args);
    render(<GoogleTag containerId="GTM-ABC1234" />);
    consent({ marketing: true });
    expect(calls[0]?.[1]).toBe("update");
  });
});
