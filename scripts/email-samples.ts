/**
 * Renders a sample of every email in English and Arabic with made-up data
 * (src/lib/email/previews.tsx). Always writes HTML and plain-text previews to
 * .email-previews/ with an index (open index.html in a browser; English and
 * Arabic side by side, with each email's size). With an address and
 * RESEND_API_KEY set, it also sends each one through Resend so you can see
 * them in a real inbox. Nothing is written to Firestore.
 *
 *   npm run email:samples                         previews only
 *   npm run email:samples -- you@example.com      previews, and send English to that inbox
 *   npm run email:samples -- you@example.com ar   …and send Arabic instead
 *   npm run email:samples -- you@example.com all  …send both languages
 *
 * Uses RESEND_API_KEY, EMAIL_FROM and NEXT_PUBLIC_SITE_URL from .env.local.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadEnvConfig } from "@next/env";

async function main() {
  loadEnvConfig(process.cwd());
  const to = process.argv[2]?.trim();
  const which = (process.argv[3]?.trim() ?? "en") as "en" | "ar" | "all";
  if (to && !to.includes("@"))
    throw new Error("Usage: npm run email:samples -- you@example.com [en|ar|all]");

  // Imported after the env is loaded: the templates read the site URL.
  const { Resend } = await import("resend");
  const { emailPreviews } = await import("../src/lib/email/previews");
  const { renderEmail } = await import("../src/lib/email/render");
  const { GMAIL_CLIP_BYTES } = await import("../src/lib/email/theme");

  const dir = join(process.cwd(), ".email-previews");
  mkdirSync(dir, { recursive: true });
  const key = process.env.RESEND_API_KEY;
  const resend = to && key ? new Resend(key) : null;
  const from = process.env.EMAIL_FROM ?? "Texora <onboarding@resend.dev>";
  if (to && !key) console.log("RESEND_API_KEY is not set in .env.local: writing previews only.");

  const samples = emailPreviews();
  const rows: string[] = [];
  for (const [name, title, template] of samples) {
    const cells: string[] = [];
    for (const locale of ["en", "ar"] as const) {
      const { html, text } = await renderEmail(template, locale);
      const file = `${name}.${locale}`;
      writeFileSync(join(dir, `${file}.html`), html);
      writeFileSync(join(dir, `${file}.txt`), text);
      const kb = (Buffer.byteLength(html) / 1024).toFixed(1);
      const over = Buffer.byteLength(html) > GMAIL_CLIP_BYTES;
      if (over) console.log(`  ! ${file} is ${kb} KB: Gmail will clip it`);
      cells.push(
        `<td><a href="${file}.html">${locale === "en" ? "English" : "العربية"}</a> · <a href="${file}.txt">text</a> <small${over ? ' style="color:#9a2a1f"' : ""}>${kb} KB</small></td>`,
      );
      if (!resend || !to || (which !== "all" && which !== locale)) continue;
      const { error } = await resend.emails.send({
        from,
        to,
        replyTo: "admin@texora.io",
        subject: `[Sample ${locale.toUpperCase()}] ${title}`,
        html,
        text,
      });
      console.log(error ? `  ✗ ${file}: ${error.message}` : `  ✓ sent ${file}`);
      // Resend allows a few requests a second.
      await new Promise((r) => setTimeout(r, 600));
    }
    rows.push(`<tr><th>${title}</th>${cells.join("")}</tr>`);
  }
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><meta charset="utf-8"><title>Texora emails</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:32px;color:#1a1a1a;background:#faf8f5}th{text-align:left;font-weight:500;padding:6px 24px 6px 0}td{padding:6px 24px 6px 0}a{color:#4b5320}small{color:#6e6963}</style>
<h1>Texora emails</h1><p>${samples.length} emails, each in English and Arabic.</p><table>${rows.join("")}</table>`,
  );
  console.log(`
${samples.length * 2} previews in ${join(dir, "index.html")}`);
  if (resend) console.log(`Sent to ${to} from ${from}.`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
