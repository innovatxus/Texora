import { highlightsAsProse, smoothProse } from "./prose";

describe("product copy as smooth sentences", () => {
  it("turns bullet lines into punctuated sentences", () => {
    expect(
      smoothProse("A relaxed linen shirt.\n• Breathable linen\n• mother-of-pearl buttons"),
    ).toBe("A relaxed linen shirt. Breathable linen. Mother-of-pearl buttons.");
    expect(smoothProse("Wear it open.\n\n- Midi length\n1. Two pockets!")).toBe(
      "Wear it open.\n\nMidi length. Two pockets!",
    );
  });

  it("leaves text without bullets as written", () => {
    const text = "Fine pleats and a wrap neckline.\n\nWear it with heels.";
    expect(smoothProse(text)).toBe(text);
    expect(smoothProse("A well-cut, long-sleeved dress")).toBe("A well-cut, long-sleeved dress");
  });

  it("writes highlights as sentences, Arabic too", () => {
    expect(highlightsAsProse(["Fine all-over pleats", "wrap V-neck.", " "])).toBe(
      "Fine all-over pleats. Wrap V-neck.",
    );
    expect(highlightsAsProse(["بليسيه", "ياقة V"])).toBe("بليسيه. ياقة V.");
  });
});
