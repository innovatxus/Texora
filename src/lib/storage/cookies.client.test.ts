import { cookieDomains, deleteThirdPartyCookies } from "./cookies.client";

const names = () =>
  document.cookie
    .split(/;\s*/)
    .filter(Boolean)
    .map((part) => part.slice(0, part.indexOf("=")));

describe("third-party cookies", () => {
  it("covers the host and every parent domain, but not the top-level domain", () => {
    expect(cookieDomains("www.texora.example")).toEqual([
      "",
      "; Domain=.www.texora.example",
      "; Domain=.texora.example",
    ]);
    expect(cookieDomains("localhost")).toEqual([""]);
    expect(cookieDomains("127.0.0.1")).toEqual([""]);
  });

  it("deletes Google's analytics cookies when analytics is turned off, and only those", () => {
    document.cookie = "_ga=GA1.1.123";
    document.cookie = "_ga_ABC123=GS1.1.456";
    document.cookie = "_gcl_au=1.1.789";
    document.cookie = "tx_keep=1";
    deleteThirdPartyCookies("analytics");
    expect(names()).not.toContain("_ga");
    expect(names()).not.toContain("_ga_ABC123");
    expect(names()).toContain("_gcl_au");
    expect(names()).toContain("tx_keep");
    deleteThirdPartyCookies("marketing");
    expect(names()).not.toContain("_gcl_au");
    document.cookie = "tx_keep=; max-age=0";
  });
});
