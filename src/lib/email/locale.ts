// No "server-only" guard: translation is safe anywhere, and the preview
// tooling renders emails outside Next.js. Sending stays server-only (send.ts).
import { AsyncLocalStorage } from "node:async_hooks";
import { catalogueFor } from "@/i18n/catalogue";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { createTranslator, type Translator } from "@/i18n/translate";
import { emailAr } from "./locale-ar";

/**
 * An email's language. sendEmail renders each email inside its language, so
 * templates call `et(text)` like `t(text)` without passing a translator down
 * every component; parallel sends never mix languages.
 */
const current = new AsyncLocalStorage<Translator>();
const english = createTranslator(DEFAULT_LOCALE, {});

/** The translator for an email in a language (site text plus email-only text). */
export function emailTranslator(locale: Locale): Translator {
  return createTranslator(locale, locale === "ar" ? { ...catalogueFor(locale), ...emailAr } : {});
}

/** Renders `fn` in an email's language. */
export function inEmailLanguage<T>(locale: Locale, fn: () => T): T {
  return current.run(emailTranslator(locale), fn);
}

/** Renders `fn` with a given translator (tests use one that records missing text). */
export function withEmailTranslator<T>(translator: Translator, fn: () => T): T {
  return current.run(translator, fn);
}

/** The email being rendered's translator (English outside sendEmail, e.g. previews). */
export function emailT(): Translator {
  return current.getStore() ?? english;
}

/** `et(text)`: English text in the email's language. */
export const et = ((source: string | null | undefined, values?: Parameters<Translator>[1]) =>
  emailT()(source, values)) as Translator;
Object.defineProperties(et, {
  locale: { get: () => emailT().locale },
  plural: { value: (...args: Parameters<Translator["plural"]>) => emailT().plural(...args) },
  money: { value: (...args: Parameters<Translator["money"]>) => emailT().money(...args) },
  number: { value: (...args: Parameters<Translator["number"]>) => emailT().number(...args) },
  date: { value: (...args: Parameters<Translator["date"]>) => emailT().date(...args) },
});
