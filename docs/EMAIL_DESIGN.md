# Email design system

Texora's emails are an extension of the website. Every colour, font, size and shape comes from a website token, and every email is assembled only from the shared component library. This guide explains how the website maps to email, how to preview and add emails, and what keeps them deliverable.

## Where things live

| File                                 | What it holds                                                                                    |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `src/lib/email/theme.ts`             | Email tokens. Each value is a website token's literal, with a comment naming its source.         |
| `src/lib/email/templates/Layout.tsx` | The component library. Templates import only from here.                                          |
| `src/lib/email/templates/*.tsx`      | One file per area (merchant account, orders, returns…). Each email is a typed component.         |
| `src/lib/email/locale-ar.ts`         | Egyptian Arabic for email-only text; the rest comes from the site's catalogue.                   |
| `src/lib/email/render.ts`            | Renders HTML (with the Outlook font fallback) and plain text in the email's language.            |
| `src/lib/email/send.ts`              | Sends through Resend with Reply-To and unsubscribe headers; failed sends are retried for 3 days. |
| `src/lib/email/security.ts`          | Password changed and email changed notices.                                                      |
| `src/lib/email/previews.tsx`         | Realistic sample data for every email (previews and tests only; never sent to customers).        |
| `src/lib/email/emails.test.tsx`      | Renders every email in both languages and checks translation, size, language and structure.      |

## How the website maps to email

| Website                                                                 | Email                                                                                                                        |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Page background `canvas` `#faf8f5`                                      | Email background; content sits directly on it (no floating card).                                                            |
| Header wordmark (`navigation/Logo.tsx`): Cormorant, 0.28em, brand green | `BrandHeader`: the same wordmark as live text (reads with images off), context label under it, hairline below.               |
| Label style `text-label` (12px, 500, 0.08em, uppercase)                 | Eyebrows, context label, footer links, progress stages, status badges.                                                       |
| Headlines in Cormorant (`--text-3xl`, `--text-2xl`)                     | `EmailHeading` 36px (30px on phones), `EmailSubheading` 24px.                                                                |
| Body `--text-base` 16px / 1.6 in `ink-soft`                             | `EmailText`; secondary text 14px; legal text 12px.                                                                           |
| Primary button: square, 48px tall, 24px padding, label text             | `EmailButton` in **brand green** (owner decision; the site's is ink), full width on phones, hover `brand-strong`.            |
| Secondary button: 1px ink outline                                       | `EmailButton variant="secondary"`.                                                                                           |
| Divider `bg-line`                                                       | `EmailDivider`.                                                                                                              |
| Panels: white with a `line` border                                      | `EmailPanel`, `EmailFacts` / `InfoTable`, `EmailCode`, `EmailQrCode`.                                                        |
| Notices: 1px coloured border on white                                   | `EmailNotice` / `EmailCallout` (`info`, `success`, `warning`, `danger`, `security`).                                         |
| Badge: label text in a status colour on white                           | `EmailStatusBadge` (`approved`, `pending`, `action_required`, `rejected`).                                                   |
| Product lists                                                           | `ProductRow` / `EmailItems`: optional 64×80 thumbnail, name, details, price.                                                 |
| Footer on `surface-muted` with a top hairline                           | Footer: note about this email, tagline, `SupportBlock`, links, why they got it, address, unsubscribe (optional emails only). |

**Fonts.** Inter and IBM Plex Sans Arabic for text, Cormorant Garamond and Amiri for headlines, loaded from Google Fonts where the client allows (Apple Mail, iOS Mail). Elsewhere the website's own fallbacks apply (`ui-sans-serif, system-ui, sans-serif` and `Georgia, ui-serif, serif`). Outlook for Windows ignores those keywords, so it gets Arial (sans, with Arabic glyphs) and Georgia through an `mso` conditional style.

**Contrast.** Every text pair meets WCAG AA: ink on canvas 16.4, ink-soft 8.7, ink-subtle 5.1 (4.66 on surface-muted), brand 7.8, white on brand 8.2, warning on white 5.5.

**Dark mode.** The website has no dark theme, so emails declare light only (`color-scheme: light`). Apple Mail keeps the design as is; Outlook.com is told to keep the brand colours. The Gmail apps may still invert colours on their own; the wordmark is live text, so it stays readable either way.

**Greeting.** First name, then shop name, then "Welcome," (`EmailGreeting`). Never the username. Merchants can give a first name at registration and change it in Settings › Account; shoppers give one when they sign up.

**Language.** Each email renders in the recipient's language: merchants by their saved portal language, shoppers by the page they were on (orders store theirs). Copy passed to a component as a plain string is translated automatically; data (names, amounts, product names) is shown as given. The rendering test fails if any English is left in an Arabic email.

## Previewing

```
npm run email:samples                          # writes .email-previews/index.html
npm run email:samples -- you@example.com       # also sends the English samples to an inbox
npm run email:samples -- you@example.com ar    # …the Arabic ones
npm run email:samples -- you@example.com all   # …both
```

The index lists every email with English and Arabic side by side, a plain-text version of each and its size (Gmail clips messages over 102 KB). Sending needs `RESEND_API_KEY` in `.env.local`.

## Adding an email

1. Write a typed component in `src/lib/email/templates/`, built only from `Layout.tsx` components (no inline styles). Pass copy as plain English strings or through `et()`; pass a `preview` line and an `audience`.
2. Send it from the server with `sendEmail({ to, subject, template, kind, locale })`. Build the subject with `emailTranslator(locale)(…)`. For optional emails (alerts, digests) also pass `unsubscribe` with a signed one-click URL.
3. Add a sample to `src/lib/email/previews.tsx`.
4. Run `npx vitest run src/lib/email/emails.test.tsx`: it lists any text still missing from the Arabic catalogue. Add those to `src/lib/email/locale-ar.ts`.

## Sender and deliverability checklist

Sender: `Texora <admin@texora.io>` (`EMAIL_FROM`), Reply-To `admin@texora.io` (`brand.support.email`). Optional emails carry `List-Unsubscribe` and `List-Unsubscribe-Post` headers; the one-click endpoint is `/api/notifications/unsubscribe`.

- [x] **Resend domain verified** (texora.io, region eu-west-1). `/api/health` fails if it stops being verified.
- [x] **DKIM** `resend._domainkey.texora.io` TXT (Resend), plus Hostinger's own `hostingermail-*` keys.
- [x] **SPF** for the Resend return path: `send.texora.io` TXT `v=spf1 include:amazonses.com ~all` and MX to Amazon SES.
- [x] **SPF** for the root: `v=spf1 include:_spf.mail.hostinger.com ~all` (Hostinger mail). Keep a single SPF record on the root.
- [ ] **DMARC**: now `v=DMARC1; p=none`. After two clean weeks of reports, move to `p=quarantine; rua=mailto:admin@texora.io`, then `p=reject`.
- [ ] **A real mailbox for replies.** Replies go to `admin@texora.io`; make sure that mailbox exists in Hostinger and someone reads it.
- [ ] **Optional: a dedicated sender** such as `notifications@texora.io`, once a mailbox for `support@texora.io` exists. Change `EMAIL_FROM` and `brand.support.email`.
- [ ] **Optional: BIMI** (the logo next to emails in Gmail and Apple Mail) needs DMARC at `quarantine` or `reject`, an SVG Tiny PS logo file and, for Gmail, a VMC certificate.

If emails stop arriving, check the Resend domain status first: on 2026-12-10 its DKIM record disappeared from Hostinger DNS and every send was refused until it was restored.
