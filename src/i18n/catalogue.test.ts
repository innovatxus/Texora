import { readdirSync, readFileSync } from "node:fs";

import { join, relative } from "node:path";

import { emailAr } from "@/lib/email/locale-ar";

import { ar } from "./ar";

/** Folders whose text is translated: the shop, the merchant portal and the back office. */

const SCOPE = [
  "src/app/[lang]/(storefront)",

  "src/app/[lang]/(checkout)",
  "src/app/[lang]/(merchant)",
  "src/app/[lang]/(merchant-auth)",
  "src/app/[lang]/(admin)",
  "src/app/[lang]/(staff-auth)",

  "src/app/[lang]/access-denied",

  "src/components",

  "src/lib",

  "src/config",
];

const OUT_OF_SCOPE = [/\.test\.tsx?$/];

const ROOT_PAGES = [
  "not-found.tsx",

  "forbidden.tsx",

  "unauthorized.tsx",

  "page-not-found/page.tsx",
];

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);

    return e.isDirectory() ? files(p) : /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

const STR = String.raw`"((?:[^"\\]|\\.)*)"`;

const CALL = new RegExp(String.raw`\bt\(\s*` + STR, "g");

const PLURAL = new RegExp(
  String.raw`\bt\.plural\(\s*[^,]+,\s*` + STR + String.raw`,\s*` + STR,

  "g",
);

const ELEMENT = new RegExp(String.raw`<T>\{\s*` + STR + String.raw`\s*\}</T>`, "g");

const EMAIL_CALL = new RegExp(String.raw`(?:\bet|emailTranslator\([^)]*\))\(\s*` + STR, "g");

const unquote = (s: string) => JSON.parse(`"${s}"`) as string;

/** Every literal handed to t(), t.plural() or <T> in the translated areas, with its file. */

function usedKeys(): Map<string, string> {
  const root = process.cwd();

  const all = [
    ...SCOPE.flatMap((d) => files(join(root, d))),

    ...ROOT_PAGES.map((f) => join(root, "src/app/[lang]", f)),
  ].filter((f) => !OUT_OF_SCOPE.some((rx) => rx.test(relative(root, f).split("\\").join("/"))));

  const keys = new Map<string, string>();

  const add = (key: string, file: string) => {
    if (!keys.has(key)) keys.set(key, relative(root, file));
  };

  for (const f of all) {
    const src = readFileSync(f, "utf8");

    for (const m of src.matchAll(CALL)) add(unquote(m[1] ?? ""), f);

    for (const m of src.matchAll(PLURAL)) add(unquote(m[2] ?? ""), f);

    for (const m of src.matchAll(ELEMENT)) add(unquote(m[1] ?? ""), f);
  }

  return keys;
}

/** Every literal handed to et() or an email translator, in the email templates and senders. */

function emailKeys(): Map<string, string> {
  const root = process.cwd();

  const keys = new Map<string, string>();

  for (const f of [...files(join(root, "src/lib"))].filter((f) => !/\.test\.tsx?$/.test(f))) {
    const src = readFileSync(f, "utf8");

    if (!src.includes("et(") && !src.includes("emailTranslator(")) continue;

    for (const m of src.matchAll(EMAIL_CALL)) {
      const key = unquote(m[1] ?? "");

      if (!keys.has(key)) keys.set(key, relative(root, f));
    }
  }

  return keys;
}

// Reading every source file takes a few seconds on a busy machine.
describe("Arabic catalogue", { timeout: 30_000 }, () => {
  it("translates every text in the shopper emails", () => {
    const all = { ...ar, ...emailAr };

    const missing = [...emailKeys()].filter(([key]) => !(key in all)).map(([k, f]) => `${f}: ${k}`);

    expect(missing).toEqual([]);
  });

  it("translates every text the shop shows", () => {
    const missing = [...usedKeys()]
      .filter(([key]) => !(key in { ...ar, ...emailAr }))
      .map(([k, f]) => `${f}: ${k}`);

    expect(missing).toEqual([]);
  });

  it("keeps every placeholder in the translation", () => {
    const names = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))];

    const wrong = Object.entries({ ...ar, ...emailAr }).flatMap(([key, value]) => {
      const need = names(key);

      const forms = typeof value === "string" ? [value] : Object.values(value);

      return forms

        .filter((v) => {
          const have = names(v);

          // Plural forms may spell the number out ("منتجين"); other names must all stay.

          return (
            have.some((h) => !need.includes(h)) ||
            need.some((n) => n !== "count" && !have.includes(n))
          );
        })

        .map((v) => `${key} → ${v}`);
    });

    expect(wrong).toEqual([]);
  });
});
