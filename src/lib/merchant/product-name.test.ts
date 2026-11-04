import { productNameSuggestions } from "@/config/product-names";
import { checkProductName, correctWord, editDistance } from "./product-name";

describe("product name spelling", () => {
  it("counts a swap of neighbouring letters as one edit", () => {
    expect(editDistance("hoddie", "hoodie")).toBe(1);
    expect(editDistance("sweatshrit", "sweatshirt")).toBe(1);
  });

  it("corrects close misspellings and common ways of writing", () => {
    expect(correctWord("hoddie")).toBe("hoodie");
    expect(correctWord("sweatshrit")).toBe("sweatshirt");
    expect(correctWord("linnen")).toBe("linen");
    expect(correctWord("tshirt")).toBe("t-shirt");
    expect(correctWord("galabeya")).toBe("jalabiya");
  });

  it("leaves known and unknown words alone", () => {
    expect(correctWord("hoodie")).toBeNull();
    expect(correctWord("hoodies")).toBeNull();
    expect(correctWord("Nefertiti")).toBeNull();
    expect(checkProductName("Linen Midi Dress")).toEqual({ suggestion: null, corrections: [] });
  });

  it("suggests the whole name in the merchant's case", () => {
    expect(checkProductName("Cotton Crewnek Sweatshrit")).toEqual({
      suggestion: "Cotton Crewneck Sweatshirt",
      corrections: [
        { from: "Crewnek", to: "Crewneck" },
        { from: "Sweatshrit", to: "Sweatshirt" },
      ],
    });
    expect(checkProductName("ZIP-UP HODDIE").suggestion).toBe("ZIP-UP HOODIE");
    expect(checkProductName("Men's Tshirt").suggestion).toBe("Men's T-Shirt");
  });

  it("offers every kind of sweatshirt for the Sweatshirts category", () => {
    const names = productNameSuggestions("men/sweatshirts");
    for (const name of [
      "Crewneck Sweatshirt",
      "Pullover Hoodie",
      "Zip-Up Hoodie",
      "Quarter-Zip Sweatshirt",
    ]) {
      expect(names).toContain(name);
    }
  });
});
