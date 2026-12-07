import { CURRENCY, TIME_ZONE } from "@/config/locale";
import { DEFAULT_LOCALE, intlLocale, type Locale } from "./config";

/** Arabic has six plural forms (zero, one, two, few, many, other). */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
/** English source text → its translation. English itself needs no catalogue. */
export type Catalogue = Readonly<Record<string, string | PluralForms>>;
export type Values = Readonly<Record<string, string | number>>;

/** Fills `{name}` placeholders. Unknown placeholders are left as they are. */
function fill(template: string, values?: Values): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export interface Translator {
  /** `t("Add to bag")`, `t("Hello {name}", { name })`. Untranslated text falls back to English. */
  (source: string | null | undefined, values?: Values): string;
  /** `t.plural(n, "{count} item", "{count} items")`: the English plural is the catalogue key. */
  plural(count: number, one: string, other: string, values?: Values): string;
  readonly locale: Locale;
  /** A price from minor units (piastres): "EGP 1,299" / "‏1,299 ج.م.‏". Whole amounts drop decimals. */
  money(minorUnits: number, currency?: string): string;
  /** A number in the page's language ("1,299"; Western digits in Arabic too). */
  number(value: number, options?: Intl.NumberFormatOptions): string;
  /** A date in the page's language, in Cairo time: "7 Dec 2026" / "٧ ديسمبر ٢٠٢٦" (Western digits). */
  date(value: Date | string | number, options?: Intl.DateTimeFormatOptions): string;
}

/** Date and time, e.g. "Oct 19, 3:04 PM" / "19 أكتوبر، 3:04 م". */
export const DATE_TIME: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

const DEFAULT_DATE: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};
const formatters = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();
function cached<T extends Intl.NumberFormat | Intl.DateTimeFormat>(key: string, make: () => T): T {
  let f = formatters.get(key);
  if (!f) {
    f = make();
    formatters.set(key, f);
  }
  return f as T;
}

export function createTranslator(locale: Locale, catalogue: Catalogue): Translator {
  const rules = new Intl.PluralRules(locale);
  const t = ((source: string | null | undefined, values?: Values) => {
    if (!source) return "";
    if (locale === DEFAULT_LOCALE) return fill(source, values);
    const entry = catalogue[source];
    const text = entry === undefined ? source : typeof entry === "string" ? entry : entry.other;
    return fill(text, values);
  }) as Translator & {
    plural: Translator["plural"];
    money: Translator["money"];
    number: Translator["number"];
    date: Translator["date"];
  };
  t.plural = (count, one, other, values) => {
    const all = { count, ...values };
    const entry = locale === DEFAULT_LOCALE ? undefined : catalogue[other];
    if (entry === undefined) return fill(count === 1 ? one : other, all);
    if (typeof entry === "string") return fill(entry, all);
    return fill(entry[rules.select(count)] ?? entry.other, all);
  };
  Object.defineProperty(t, "locale", { value: locale });
  const tag = intlLocale(locale);
  t.money = (minorUnits, currency = CURRENCY) => {
    const decimals = minorUnits % 100 === 0 ? 0 : 2;
    const f = cached(
      `m:${tag}:${currency}:${decimals}`,
      () =>
        new Intl.NumberFormat(tag, {
          style: "currency",
          currency,
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }),
    );
    return f.format(minorUnits / 100);
  };
  t.number = (value, options) =>
    cached(
      `n:${tag}:${JSON.stringify(options ?? {})}`,
      () => new Intl.NumberFormat(tag, options),
    ).format(value);
  t.date = (value, options = DEFAULT_DATE) =>
    cached(
      `d:${tag}:${JSON.stringify(options)}`,
      () => new Intl.DateTimeFormat(tag, { timeZone: TIME_ZONE, ...options }),
    ).format(value instanceof Date ? value : new Date(value));
  return t;
}
