import { describe, expect, it } from "vitest";
import { isRealProfile } from "@/config/navigation";
import { siteStructuredData } from "./site-structured-data";

describe("siteStructuredData", () => {
  it("describes the organisation and the website with absolute URLs", () => {
    const [org, site] = siteStructuredData({
      origin: "https://www.texora.io",
      name: "Texora",
      logoPath: "/icons/icon-512.png",
      email: "admin@texora.io",
      phone: "+20 2 2735 0141",
      profiles: ["https://www.instagram.com/texora/"],
    });
    expect(org).toMatchObject({
      "@type": "Organization",
      url: "https://www.texora.io/",
      logo: "https://www.texora.io/icons/icon-512.png",
      sameAs: ["https://www.instagram.com/texora/"],
    });
    expect(site).toMatchObject({ "@type": "WebSite", inLanguage: ["en-EG", "ar-EG"] });
  });
});

describe("isRealProfile", () => {
  it("leaves out placeholder links without an account", () => {
    expect(isRealProfile("https://wa.me/")).toBe(false);
    expect(isRealProfile("https://t.me/")).toBe(false);
    expect(isRealProfile("https://wa.me/201012345678")).toBe(true);
    expect(isRealProfile("https://www.tiktok.com/@texora_global_cairo")).toBe(true);
  });
});
