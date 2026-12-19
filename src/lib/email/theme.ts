/**
 * Email design tokens. Mail clients can't read CSS variables, so each value
 * here is the literal of a website token; the comment names the source in
 * src/styles/tokens.css, globals.css or fonts.ts. Change the website token
 * first, then mirror it here. Nothing in this file is email-only except where
 * a comment says why (sizes raised to readability minimums, Outlook fonts).
 */

/** Colours: one-to-one with the website's @theme tokens (tokens.css). */
export const color = {
  /** --color-canvas: page background. */
  canvas: "#faf8f5",
  /** --color-surface: panels and cards; text on the primary button. */
  surface: "#ffffff",
  /** --color-surface-muted: muted panels (the site footer background). */
  surfaceMuted: "#f1ede7",
  /** --color-ink: headings and main text. */
  ink: "#1a1a1a",
  /** --color-ink-soft: body copy. */
  inkSoft: "#4a4744",
  /** --color-ink-subtle: hints and meta text. */
  inkSubtle: "#6e6963",
  /** --color-brand: the wordmark, links and (by owner decision) email buttons. */
  brand: "#4b5320",
  /** --color-brand-strong: pressed/hover shade of the brand. */
  brandStrong: "#3a4119",
  /** --color-brand-tint: soft brand background. */
  brandTint: "#eef0e4",
  /** --color-line: hairline dividers and borders. */
  line: "#ddd7cf",
  /** --color-line-strong: emphasised rules. */
  lineStrong: "#1a1a1a",
  /** --color-accent: editorial accent (the tagline). */
  accent: "#6b5b45",
  /** --color-sale: errors and rejections. */
  sale: "#9a2a1f",
  /** --color-success: approvals and completed states. */
  success: "#2f5d3a",
  /** --color-warning: things that need action. */
  warning: "#8a6100",
} as const;

export type ColorToken = keyof typeof color;

/**
 * Font stacks: the website's families (fonts.ts) followed by the fallbacks
 * the website defines in globals.css (`--font-sans`, `--font-display`).
 */
export const font = {
  /** --font-sans: Inter, then ui-sans-serif, system-ui, sans-serif. */
  sans: "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
  /** --font-sans on Arabic pages: IBM Plex Sans Arabic first. */
  sansArabic: "'IBM Plex Sans Arabic', Inter, ui-sans-serif, system-ui, 'Segoe UI', sans-serif",
  /** --font-display: Cormorant Garamond, then Georgia, ui-serif, serif. */
  display: "'Cormorant Garamond', Georgia, ui-serif, serif",
  /** --font-display on Arabic pages: Amiri alongside Cormorant Garamond. */
  displayArabic: "Amiri, 'Cormorant Garamond', Georgia, ui-serif, serif",
  /** Codes (gift cards, returns): the system monospace, as the site's font-mono. */
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  /**
   * Outlook for Windows ignores web fonts and the ui-/system- keywords and
   * falls back to Times New Roman. Arial (sans, with Arabic glyphs) and
   * Georgia (already in the site's display stack) keep the categories.
   */
  outlookSans: "Arial, sans-serif",
  outlookDisplay: "Georgia, serif",
} as const;

/** Google Fonts stylesheet with the site's four families (clients that allow web fonts). */
export const FONT_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cormorant+Garamond:wght@400;500&family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Inter:wght@400;500;600&display=swap";

/**
 * Type scale from tokens.css (--text-*), in px with px line heights (email
 * clients round unitless ones unevenly). Fluid sizes use their desktop end;
 * `mobile` is the small-screen end of the same clamp().
 */
export const text = {
  /** --text-xs 12px / 1.5: footer and legal (meets the 12px minimum). */
  xs: { size: 12, line: 18 },
  /** --text-sm 14px / 1.5: secondary text. */
  sm: { size: 14, line: 21 },
  /** --text-base 16px / 1.6: body. */
  base: { size: 16, line: 26 },
  /** --text-lg 18px / 1.55: lead paragraphs and emphasised values. */
  lg: { size: 18, line: 28 },
  /** --text-2xl 24–28px / 1.3: section headings. */
  "2xl": { size: 28, line: 36, mobile: 24, mobileLine: 31 },
  /** --text-3xl 30–36px / 1.2: the email headline. */
  "3xl": { size: 36, line: 43, mobile: 30, mobileLine: 36 },
  /** --text-4xl 36–48px / 1.1: large amounts and codes. */
  "4xl": { size: 48, line: 53, mobile: 36, mobileLine: 40 },
} as const;

/** The site's `text-label` utility: 12px, weight 500, 0.08em tracking, uppercase. */
export const label = {
  fontSize: 12,
  lineHeight: "17px",
  fontWeight: 500,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
} as const;

/** The wordmark (navigation/Logo.tsx): display serif, 0.28em tracking, brand green. */
export const wordmark = {
  /** text-2xl at its desktop end. */
  fontSize: 28,
  lineHeight: "32px",
  letterSpacing: "0.28em",
} as const;

/**
 * Spacing: Tailwind's 4px unit, with the site's layout tokens.
 * --spacing-gutter-mobile 16px, --spacing-gutter-desktop 40px.
 */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  gutterMobile: 16,
  gutterDesktop: 40,
} as const;

/** Layout: one 600px column, as wide as clients render reliably. */
export const layout = {
  maxWidth: 600,
  /** Matches --breakpoint-sm (40rem) closely enough for the mobile rules. */
  mobileBreakpoint: 600,
} as const;

/** Buttons: the site's `md` size (h-12 px-6), square corners (--radius none). */
export const button = {
  height: 48,
  paddingX: 24,
  /** (48 - 18 line) / 2. */
  paddingY: 15,
  lineHeight: "18px",
} as const;

/** Status tones, as the site's Badge (primitives/Badge.tsx): coloured text on white. */
export const tone = {
  approved: { text: color.success, background: color.surface, border: color.success },
  pending: { text: color.ink, background: color.surfaceMuted, border: color.surfaceMuted },
  action_required: { text: color.warning, background: color.surface, border: color.warning },
  rejected: { text: color.sale, background: color.surface, border: color.sale },
} as const;

export type StatusTone = keyof typeof tone;

/**
 * Notices, as the site draws them (a 1px coloured border on white, e.g.
 * `border border-sale bg-surface`). Security uses line-strong (ink).
 */
export const callout = {
  info: { border: color.brand, title: color.brand },
  success: { border: color.success, title: color.success },
  warning: { border: color.warning, title: color.warning },
  danger: { border: color.sale, title: color.sale },
  security: { border: color.lineStrong, title: color.ink },
} as const;

export type CalloutTone = keyof typeof callout;

/** Gmail clips messages over 102KB; templates are checked against this in tests. */
export const GMAIL_CLIP_BYTES = 102 * 1024;
