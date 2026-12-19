import { render } from "@react-email/render";
import { vi } from "vitest";
import { catalogueFor } from "@/i18n/catalogue";
import { createTranslator, type Catalogue } from "@/i18n/translate";
import { withEmailTranslator } from "./locale";
import { emailAr } from "./locale-ar";
import { emailPreviews } from "./previews";
import { renderEmail } from "./render";
import { GMAIL_CLIP_BYTES } from "./theme";

vi.mock("@/lib/env/client", () => ({
  clientEnv: { NEXT_PUBLIC_SITE_URL: "https://www.texora.io" },
}));

const previews = emailPreviews();

describe("every email", () => {
  it("has no English left when sent in Arabic", async () => {
    const known: Catalogue = { ...catalogueFor("ar"), ...emailAr };
    const missing = new Set<string>();
    const recording = new Proxy(known, {
      get(target, key: string) {
        const value = target[key];
        // English text that isn't in the catalogue would show in English.
        // (Already-translated text passes through again: it has Arabic in it.)
        if (value === undefined && /[A-Za-z]{2}/.test(key) && !/[\u0600-\u06ff]/.test(key))
          missing.add(key);
        return value;
      },
    });
    const t = createTranslator("ar", recording);
    for (const [, , template] of previews) {
      await withEmailTranslator(t, () => render(template));
    }
    expect([...missing].sort()).toEqual([]);
  });

  it.each(previews.map(([name, , template]) => [name, template] as const))(
    "%s renders in both languages, under Gmail's clipping size, with language and direction set",
    async (_name, template) => {
      for (const locale of ["en", "ar"] as const) {
        const { html, text } = await renderEmail(template, locale);
        expect(Buffer.byteLength(html)).toBeLessThan(GMAIL_CLIP_BYTES);
        expect(html).toContain(
          locale === "ar" ? '<html dir="rtl" lang="ar-EG">' : '<html dir="ltr" lang="en">',
        );
        // Layout tables are hidden from screen readers; one h1 per email.
        expect(html).toContain('role="presentation"');
        expect(html.match(/<h1/g)).toHaveLength(1);
        expect(html).toContain("<!--[if mso]>");
        expect(text.trim().length).toBeGreaterThan(100);
        expect(text).not.toMatch(/undefined|\[object Object\]|NaN/);
      }
    },
  );

  it("never greets a merchant by username", async () => {
    const verify = previews.find(([name]) => name === "merchant-verify-no-name");
    if (!verify) throw new Error("The no-name verify sample is missing");
    const { text } = await renderEmail(verify[2], "en");
    expect(text).toContain("Welcome,");
    const ar = await renderEmail(verify[2], "ar");
    expect(ar.text).not.toContain("Welcome,");
  });
});
