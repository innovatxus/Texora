import { colourFromName, NAMED_COLOURS } from "./colour-names";

describe("colour names", () => {
  it("finds the real colour for a name", () => {
    expect(colourFromName("Navy")?.hex).toBe("#1f2a44");
    expect(colourFromName("dusty rose")?.name).toBe("Dusty Rose");
    expect(colourFromName("Gray")?.name).toBe("Grey");
    expect(colourFromName("Washed Olive")?.name).toBe("Olive");
    expect(colourFromName("Navy Blue")?.family).toBe("blue");
    expect(colourFromName("Nile Sunset")).toBeUndefined();
  });

  it("has a valid swatch for every colour", () => {
    for (const colour of NAMED_COLOURS) expect(colour.hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(new Set(NAMED_COLOURS.map((c) => c.name)).size).toBe(NAMED_COLOURS.length);
  });
});
