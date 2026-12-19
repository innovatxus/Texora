import { render } from "@react-email/render";
import type { ReactElement } from "react";
import type { Locale } from "@/i18n/config";
import { inEmailLanguage } from "./locale";
import { font } from "./theme";

/**
 * Outlook for Windows ignores web fonts and falls back to Times New Roman;
 * this gives it the closest system fonts in the same category (theme.ts).
 */
const OUTLOOK_FONTS = `<!--[if mso]><style>body,table,td,th,p,a,span,li,h1,h2,h3{font-family:${font.outlookSans} !important;}h1,h2,.tx-display{font-family:${font.outlookDisplay} !important;}</style><![endif]-->`;

/**
 * Renders an email in its language: the HTML (with the Outlook font
 * fallback) and the plain-text version. Used for sending and for previews.
 */
export async function renderEmail(
  template: ReactElement,
  locale: Locale = "en",
): Promise<{ html: string; text: string }> {
  const [html, text] = await inEmailLanguage(locale, () =>
    Promise.all([render(template), render(template, { plainText: true })]),
  );
  return { html: html.replace("</head>", `${OUTLOOK_FONTS}</head>`), text };
}
