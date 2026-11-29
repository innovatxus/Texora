import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { ALL_DENIED, OPEN_CONSENT_EVENT, parseConsent, serializeConsent } from "@/lib/consent";
import { resetMemoryForTests } from "@/lib/storage/local";
import { ConsentBanner } from "./ConsentBanner";

const recordConsentAction = vi.fn((input: unknown) => Promise.resolve({ ok: true, input }));
vi.mock("@/lib/storage/consent-actions", () => ({
  recordConsentAction: (input: unknown) => recordConsentAction(input),
}));

const cookie = () =>
  parseConsent(
    document.cookie
      .split(/;\s*/)
      .find((p) => p.startsWith("tx_consent="))
      ?.slice("tx_consent=".length),
  );

function setGpc(on: boolean) {
  Object.defineProperty(navigator, "globalPrivacyControl", { value: on, configurable: true });
}

beforeEach(() => {
  document.cookie = "tx_consent=; max-age=0";
  localStorage.clear();
  sessionStorage.clear();
  resetMemoryForTests();
  recordConsentAction.mockClear();
  setGpc(false);
});

describe("cookie banner", () => {
  it("offers Reject all with the same weight as Accept all", () => {
    render(<ConsentBanner />);
    const banner = screen.getByRole("region", { name: "Cookie consent" });
    const reject = within(banner).getByRole("button", { name: "Reject all" });
    const accept = within(banner).getByRole("button", { name: "Accept all" });
    expect(reject.className).toBe(accept.className);
    expect(within(banner).getByRole("link", { name: "Cookie policy" })).toBeInTheDocument();
  });

  it("Reject all saves necessary only, deletes optional data and logs the choice", () => {
    localStorage.setItem("texora-recent-searches", JSON.stringify(["linen"]));
    render(<ConsentBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Reject all" }));
    expect(cookie()).toMatchObject({ ...ALL_DENIED, necessary: true, v: 2 });
    expect(localStorage.getItem("texora-recent-searches")).toBeNull();
    expect(screen.queryByRole("region", { name: "Cookie consent" })).toBeNull();
    expect(recordConsentAction).toHaveBeenCalledWith(
      expect.objectContaining({ ...ALL_DENIED, source: "banner", version: 2, gpc: false }),
    );
  });

  it("Accept all grants every category", () => {
    render(<ConsentBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Accept all" }));
    expect(cookie()).toMatchObject({
      functional: true,
      personalization: true,
      analytics: true,
      marketing: true,
    });
  });
});

describe("cookie settings", () => {
  it("starts with nothing optional ticked and lists what each category stores", () => {
    render(<ConsentBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Customise" }));
    const dialog = screen.getByRole("dialog", { name: "Cookie settings" });
    expect(within(dialog).getByRole("checkbox", { name: "Necessary" })).toBeChecked();
    expect(within(dialog).getByRole("checkbox", { name: "Necessary" })).toBeDisabled();
    for (const name of ["Functional", "Personalisation", "Analytics", "Marketing"]) {
      expect(within(dialog).getByRole("checkbox", { name })).not.toBeChecked();
    }
    const [necessaryList] = within(dialog).getAllByRole("button", { name: /What it includes/ });
    if (!necessaryList) throw new Error("no cookie list");
    fireEvent.click(necessaryList);
    expect(within(dialog).getByText("tx_consent")).toBeInTheDocument();
  });

  it("saves a custom choice, and turning a category off later deletes its data", () => {
    render(<ConsentBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Customise" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Personalisation" }));
    fireEvent.click(screen.getByRole("button", { name: "Save my choices" }));
    expect(cookie()).toMatchObject({ personalization: true, analytics: false });
    const id = cookie()?.id;

    localStorage.setItem("tx_recent_searches", JSON.stringify({ v: 1, at: Date.now(), d: ["a"] }));
    act(() => {
      window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
    });
    const dialog = screen.getByRole("dialog", { name: "Cookie settings" });
    expect(within(dialog).getByRole("checkbox", { name: "Personalisation" })).toBeChecked();
    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Personalisation" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save my choices" }));
    expect(cookie()?.personalization).toBe(false);
    expect(localStorage.getItem("tx_recent_searches")).toBeNull();
    // Same device, same consent id: one history in the log.
    expect(cookie()?.id).toBe(id);
    expect(recordConsentAction).toHaveBeenLastCalledWith(
      expect.objectContaining({ source: "preferences", personalization: false, consentId: id }),
    );
  });

  it("keeps marketing off when the browser sends Global Privacy Control", () => {
    setGpc(true);
    render(<ConsentBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Customise" }));
    const marketing = screen.getByRole("checkbox", { name: "Marketing" });
    expect(marketing).toBeDisabled();
    expect(screen.getByText(/Global Privacy Control signal/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Accept all" }));
    expect(cookie()).toMatchObject({ analytics: true, marketing: false });
    expect(recordConsentAction).toHaveBeenCalledWith(expect.objectContaining({ gpc: true }));
  });

  it("treats a stored marketing grant as off while GPC is on", async () => {
    document.cookie = `tx_consent=${serializeConsent({ ...ALL_DENIED, marketing: true })}`;
    setGpc(true);
    const { currentConsent } = await import("@/lib/storage/cookies.client");
    expect(currentConsent()?.marketing).toBe(false);
  });
});
