import { describeLifetime } from "./lifetime";

const DAY = 60 * 60 * 24;

describe("describeLifetime", () => {
  it("puts registry lifetimes in plain words", () => {
    expect(describeLifetime(null)).toBe("Until you close the tab or browser");
    expect(describeLifetime(60)).toBe("Less than a day");
    expect(describeLifetime(DAY)).toBe("1 day");
    expect(describeLifetime(5 * DAY)).toBe("5 days");
    expect(describeLifetime(30 * DAY)).toBe("1 month");
    expect(describeLifetime(180 * DAY)).toBe("6 months");
    expect(describeLifetime(365 * DAY)).toBe("12 months");
    expect(describeLifetime(730 * DAY)).toBe("2 years");
  });
});
