import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { CSSProperties, ReactNode } from "react";
import { brand } from "@/config/brand";
import { localizePath } from "@/i18n/config";
import { clientEnv } from "@/lib/env/client";
import { et } from "../locale";
import {
  button,
  callout,
  color as C,
  font,
  FONT_STYLESHEET,
  label,
  layout,
  space,
  text,
  tone as TONES,
  wordmark,
  type CalloutTone,
  type StatusTone,
} from "../theme";

/**
 * Texora's email component library. Every email is built only from these
 * components; each mirrors its website counterpart (see docs/EMAIL_DESIGN.md)
 * using the tokens in ../theme.ts. Copy passed as a plain string (titles,
 * step text, labels, notes) is translated into the email's language here;
 * data (names, amounts, product names) is shown as given.
 */

/** Kept for templates and tests that name colours directly; values are the site tokens. */
export const EMAIL_COLORS = {
  ink: C.ink,
  brand: C.brand,
  brandStrong: C.brandStrong,
  brandTint: C.brandTint,
  soft: C.inkSoft,
  subtle: C.inkSubtle,
  line: C.line,
  canvas: C.canvas,
  muted: C.surfaceMuted,
  surface: C.surface,
  accent: C.accent,
  sale: C.sale,
  success: C.success,
  warning: C.warning,
} as const;

const rtl = () => et.locale === "ar";
/** The inline start and end sides in the email's direction. */
const START = () => (rtl() ? "right" : "left");
const END = () => (rtl() ? "left" : "right");
const sans = () => (rtl() ? font.sansArabic : font.sans);
const display = () => (rtl() ? font.displayArabic : font.display);
/** Site paddings by side, so RTL mirrors them. */
const padStart = (px: number) => ({ [rtl() ? "paddingRight" : "paddingLeft"]: px });
const padEnd = (px: number) => ({ [rtl() ? "paddingLeft" : "paddingRight"]: px });

/** Copy given as a plain string is translated; anything else is shown as is. */
const tr = (node: ReactNode): ReactNode => (typeof node === "string" ? et(node) : node);

/** A site link in the email's language (`/ar/…` for Arabic). */
export const siteLink = (path: string) =>
  new URL(localizePath(path, et.locale), clientEnv.NEXT_PUBLIC_SITE_URL).toString();

/** Who an email is for: sets the header label, footer links and why they got it. */
export type EmailAudience = "customer" | "merchant" | "staff";

const AUDIENCES: Record<
  EmailAudience,
  { tag: string | null; links: ReadonlyArray<readonly [string, string]>; reason: string }
> = {
  customer: {
    tag: null,
    links: [
      ["Help centre", "/help"],
      ["Track an order", "/orders/lookup"],
      ["Delivery", "/help/shipping"],
      ["Returns", "/help/returns"],
    ],
    reason: "You're receiving this email about your account or an order.",
  },
  merchant: {
    tag: "Merchant portal",
    links: [
      ["Dashboard", "/merchant"],
      ["Orders", "/merchant/orders"],
      ["Products", "/merchant/products"],
      ["Shop settings", "/merchant/settings"],
    ],
    reason: "You're receiving this email because you sell on the marketplace.",
  },
  staff: {
    tag: "Back office",
    links: [
      ["Back office", "/admin"],
      ["Merchants", "/admin/merchants"],
      ["Orders", "/admin/orders"],
    ],
    reason: "An internal email for the team. Please don't forward it.",
  },
};

/**
 * Styles for clients that read <style>: phone layout (gutters from
 * --spacing-gutter-mobile, the small end of the fluid headings, full-width
 * buttons), the button's hover shade, and Outlook.com's dark mode, which is
 * told to keep the light design (the site has no dark theme).
 */
const STYLES = `
  .tx-btn:hover { background-color: ${C.brandStrong} !important; border-color: ${C.brandStrong} !important; }
  a { text-decoration-thickness: 1px; text-underline-offset: 3px; }
  @media only screen and (max-width: ${layout.mobileBreakpoint}px) {
    .tx-gutter { padding-left: ${space.gutterMobile}px !important; padding-right: ${space.gutterMobile}px !important; }
    .tx-h1 { font-size: ${text["3xl"].mobile}px !important; line-height: ${text["3xl"].mobileLine}px !important; }
    .tx-h2 { font-size: ${text["2xl"].mobile}px !important; line-height: ${text["2xl"].mobileLine}px !important; }
    .tx-amount { font-size: ${text["4xl"].mobile}px !important; line-height: ${text["4xl"].mobileLine}px !important; }
    .tx-btn { display: block !important; text-align: center !important; }
    .tx-stack { display: block !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important; padding-bottom: ${space[4]}px !important; }
  }
  [data-ogsc] .tx-canvas, [data-ogsb] .tx-canvas { background-color: ${C.canvas} !important; }
  [data-ogsc] .tx-muted, [data-ogsb] .tx-muted { background-color: ${C.surfaceMuted} !important; }
  [data-ogsc] .tx-brand-bg, [data-ogsb] .tx-brand-bg { background-color: ${C.brand} !important; }
  [data-ogsc] .tx-ink { color: ${C.ink} !important; }
  [data-ogsc] .tx-brand { color: ${C.brand} !important; }
`;

/** Base paragraph style: the site's body text (ink-soft, --text-base). */
const para = (size: keyof typeof text = "base"): CSSProperties => ({
  color: C.inkSoft,
  fontFamily: sans(),
  fontSize: text[size].size,
  lineHeight: `${text[size].line}px`,
  margin: `0 0 ${space[4]}px`,
});

/** The site's `text-label`: 12px, 500, 0.08em, uppercase. */
const labelStyle = (colour: string = C.inkSubtle): CSSProperties => ({
  ...label,
  color: colour,
  fontFamily: sans(),
  margin: 0,
});

/**
 * The frame every email shares, laid out like the website: the wordmark on
 * canvas over a hairline (the site header), content on canvas with the
 * desktop gutter, then a footer on surface-muted with a top hairline (the
 * site footer): a note about this email, the tagline, support, links and
 * why they got it. `unsubscribeUrl` is for optional emails only.
 */
export function EmailLayout({
  brandName,
  preview,
  children,
  footer,
  unsubscribeUrl,
  audience = "customer",
}: {
  brandName: string;
  /** Preheader: the line inboxes show after the subject. */
  preview: string;
  children: ReactNode;
  footer?: ReactNode;
  unsubscribeUrl?: string;
  audience?: EmailAudience;
}) {
  const { tag, links, reason } = AUDIENCES[audience];
  const dir = rtl() ? "rtl" : "ltr";
  return (
    <Html lang={rtl() ? "ar-EG" : "en"} dir={dir}>
      <Head>
        <link rel="stylesheet" href={FONT_STYLESHEET} />
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
        <meta name="x-apple-disable-message-reformatting" />
        <style>{STYLES}</style>
      </Head>
      <Preview>{et(preview)}</Preview>
      <Body
        className="tx-canvas"
        dir={dir}
        style={{
          backgroundColor: C.canvas,
          color: C.ink,
          fontFamily: sans(),
          margin: 0,
          padding: 0,
          textAlign: START(),
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <Container
          className="tx-canvas"
          dir={dir}
          style={{ backgroundColor: C.canvas, maxWidth: layout.maxWidth, margin: "0 auto" }}
        >
          <BrandHeader brandName={brandName} context={tag} />
          <Section
            className="tx-gutter"
            style={{ padding: `${space[2]}px ${space.gutterDesktop}px ${space[12]}px` }}
          >
            {children}
          </Section>
          <Section
            className="tx-muted tx-gutter"
            style={{
              backgroundColor: C.surfaceMuted,
              borderTop: `1px solid ${C.line}`,
              padding: `${space[10]}px ${space.gutterDesktop}px`,
            }}
          >
            {footer && (
              <Text style={{ ...para("sm"), margin: `0 0 ${space[6]}px` }}>{tr(footer)}</Text>
            )}
            <Text
              style={{
                color: C.ink,
                fontFamily: display(),
                fontSize: text["2xl"].mobile,
                lineHeight: `${text["2xl"].mobileLine}px`,
                margin: `0 0 ${space[6]}px`,
              }}
            >
              {et(brand.tagline)}
            </Text>
            <SupportBlock />
            <Text style={{ margin: `${space[6]}px 0 0`, lineHeight: "24px" }}>
              {links.map(([name, path], i) => (
                <span key={path}>
                  {i > 0 && <span style={{ color: C.line }}>{"  ·  "}</span>}
                  <Link
                    href={siteLink(path)}
                    className="tx-ink"
                    style={{ ...labelStyle(C.ink), textDecoration: "none" }}
                  >
                    {et(name)}
                  </Link>
                </span>
              ))}
            </Text>
            <Text
              style={{
                borderTop: `1px solid ${C.line}`,
                color: C.inkSubtle,
                fontFamily: sans(),
                fontSize: text.xs.size,
                lineHeight: `${text.xs.line}px`,
                margin: `${space[6]}px 0 0`,
                paddingTop: space[4],
              }}
            >
              {et(reason)}
              <br />
              {et("{brandName} · Cairo, Egypt", { brandName })}
              {unsubscribeUrl && (
                <>
                  <br />
                  <Link href={unsubscribeUrl} style={{ color: C.inkSubtle }}>
                    {et("Stop these emails")}
                  </Link>
                </>
              )}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/**
 * The site header in email form: the wordmark exactly as navigation/Logo.tsx
 * draws it (live text, so it reads with images off), the context label under
 * it in the site's label style, and a hairline below.
 */
export function BrandHeader({
  brandName,
  context,
}: {
  brandName: string;
  context?: string | null;
}) {
  return (
    <Section
      className="tx-gutter"
      style={{
        borderBottom: `1px solid ${C.line}`,
        padding: `${space[8]}px ${space.gutterDesktop}px ${space[6]}px`,
        textAlign: "center",
      }}
    >
      <Link
        href={siteLink("/")}
        aria-label={et("{brandName} home", { brandName })}
        style={{ textDecoration: "none" }}
      >
        <span
          className="tx-brand"
          style={{
            color: C.brand,
            display: "inline-block",
            fontFamily: font.display,
            fontSize: wordmark.fontSize,
            letterSpacing: wordmark.letterSpacing,
            lineHeight: wordmark.lineHeight,
            textTransform: "uppercase",
            // Tracking adds space after the last letter; this keeps it centred.
            [rtl() ? "marginLeft" : "marginRight"]: `-${wordmark.letterSpacing}`,
          }}
        >
          {brandName}
        </span>
      </Link>
      {context && (
        <Text style={{ ...labelStyle(), margin: `${space[2]}px 0 0` }}>{et(context)}</Text>
      )}
    </Section>
  );
}

/** Support email, phone and hours, each on its own line under a label. */
export function SupportBlock() {
  const line = { ...para("sm"), margin: 0 };
  return (
    <>
      <Text style={{ ...labelStyle(C.ink), margin: `0 0 ${space[2]}px` }}>
        {et("Need a hand?")}
      </Text>
      <Text style={line}>
        {et("Reply to this email or write to")}{" "}
        <Link
          href={`mailto:${brand.support.email}`}
          className="tx-brand"
          style={{ color: C.brand }}
        >
          {brand.support.email}
        </Link>
      </Text>
      <Text style={line}>
        <Link href={`tel:${brand.support.phone.replace(/\s/g, "")}`} style={{ color: C.inkSoft }}>
          <span dir="ltr">{brand.support.phone}</span>
        </Link>
        {" · "}
        {et(brand.support.hours)}
      </Text>
    </>
  );
}

/** Small tracked capitals above a headline: the site's label style in brand green. */
export function EmailEyebrow({
  children,
  color = C.brand,
}: {
  children: ReactNode;
  color?: string;
}) {
  return <Text style={{ ...labelStyle(color), margin: `${space[8]}px 0 0` }}>{tr(children)}</Text>;
}

/** The email headline: display serif at --text-3xl, with an optional eyebrow. */
export function EmailHeading({ children, eyebrow }: { children: ReactNode; eyebrow?: ReactNode }) {
  return (
    <>
      {eyebrow && <EmailEyebrow>{eyebrow}</EmailEyebrow>}
      <Heading
        as="h1"
        className="tx-h1 tx-ink"
        style={{
          color: C.ink,
          fontFamily: display(),
          fontSize: text["3xl"].size,
          fontWeight: 400,
          lineHeight: `${text["3xl"].line}px`,
          margin: `${eyebrow ? space[3] : space[8]}px 0 ${space[6]}px`,
        }}
      >
        {tr(children)}
      </Heading>
    </>
  );
}

/** A section heading inside the email: display serif at --text-2xl. */
export function EmailSubheading({ children }: { children: ReactNode }) {
  return (
    <Heading
      as="h2"
      className="tx-h2 tx-ink"
      style={{
        color: C.ink,
        fontFamily: display(),
        fontSize: text["2xl"].mobile,
        fontWeight: 400,
        lineHeight: `${text["2xl"].mobileLine}px`,
        margin: `${space[8]}px 0 ${space[3]}px`,
      }}
    >
      {tr(children)}
    </Heading>
  );
}

/**
 * "Hi Mona," from the first name, else the shop name, else "Welcome,".
 * Emails never greet by username.
 */
export function EmailGreeting({ name }: { name?: string | null }) {
  const clean = name?.trim();
  return (
    <Text style={{ ...para(), color: C.ink }}>
      {clean ? et("Hi {name},", { name: clean }) : et("Welcome,")}
    </Text>
  );
}

/** Body paragraph: --text-base in ink-soft (`small`: --text-sm for secondary text). */
export function EmailText({ children, small }: { children: ReactNode; small?: boolean }) {
  return <Text style={para(small ? "sm" : "base")}>{tr(children)}</Text>;
}

/** Inline emphasis inside a paragraph: ink, or a status colour. */
export function EmailStrong({
  children,
  tone = "ink",
}: {
  children: ReactNode;
  tone?: "ink" | "sale";
}) {
  return (
    <strong style={{ color: tone === "sale" ? C.sale : C.ink, fontWeight: 600 }}>{children}</strong>
  );
}

/** A previous price, struck through in ink-subtle. */
export function EmailStrike({ children }: { children: ReactNode }) {
  return <span style={{ color: C.inkSubtle, textDecoration: "line-through" }}>{children}</span>;
}

/**
 * The one call to action. The site's button shape (square, 48px tall, 24px
 * padding, label text) in brand green, by owner decision; secondary is the
 * site's outline button. React Email pads it so Outlook draws the same size.
 */
export function EmailButton({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
}) {
  const primary = variant === "primary";
  return (
    <Section style={{ margin: `${space[8]}px 0 ${space[6]}px` }}>
      <Button
        href={href}
        className={primary ? "tx-btn tx-brand-bg" : "tx-btn"}
        style={{
          ...label,
          backgroundColor: primary ? C.brand : "transparent",
          border: `1px solid ${primary ? C.brand : C.ink}`,
          borderRadius: 0,
          color: primary ? C.surface : C.ink,
          display: "inline-block",
          fontFamily: sans(),
          lineHeight: button.lineHeight,
          padding: `${button.paddingY}px ${button.paddingX}px`,
          textDecoration: "none",
        }}
      >
        {tr(children)}
      </Button>
    </Section>
  );
}

/**
 * For one-time links (verify, reset, invite): a short line with the link as
 * small wrapped text, in case the button can't be pressed.
 */
export function EmailLinkFallback({ href }: { href: string }) {
  return (
    <Text style={{ ...para("xs"), color: C.inkSubtle, margin: `0 0 ${space[6]}px` }}>
      {et("Button not working? Copy this link into your browser:")}
      <br />
      <Link
        href={href}
        dir="ltr"
        style={{ color: C.inkSubtle, wordBreak: "break-all", overflowWrap: "anywhere" }}
      >
        {href}
      </Link>
    </Text>
  );
}

/** A hairline between sections, as the site's subtle Divider. */
export function EmailDivider({ spacing = space[6] }: { spacing?: number }) {
  return (
    <Section style={{ borderTop: `1px solid ${C.line}`, margin: `${spacing}px 0`, height: 1 }}>
      {" "}
    </Section>
  );
}

/** A white panel with a hairline border, as the site's panels: groups related details. */
export function EmailPanel({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <Section
      style={{
        backgroundColor: C.surface,
        border: `1px solid ${C.line}`,
        margin: `${space[2]}px 0 ${space[6]}px`,
        padding: `${space[5]}px ${space[6]}px`,
        ...style,
      }}
    >
      {children}
    </Section>
  );
}

/** A notice as the site draws one: a 1px coloured border on white, a title and text. */
export function EmailNotice({
  tone = "info",
  title,
  children,
}: {
  tone?: CalloutTone;
  title?: ReactNode;
  children: ReactNode;
}) {
  const t = callout[tone];
  return (
    <Section
      style={{
        backgroundColor: C.surface,
        border: `1px solid ${t.border}`,
        margin: `${space[2]}px 0 ${space[6]}px`,
        padding: `${space[4]}px ${space[5]}px`,
      }}
    >
      {title && (
        <Text
          style={{
            color: t.title,
            fontFamily: sans(),
            fontSize: text.sm.size,
            fontWeight: 600,
            lineHeight: `${text.sm.line}px`,
            margin: `0 0 ${space[1]}px`,
          }}
        >
          {tr(title)}
        </Text>
      )}
      <Text style={{ ...para("sm"), color: C.ink, margin: 0 }}>{tr(children)}</Text>
    </Section>
  );
}

/** Same as EmailNotice; the name the design spec uses. */
export const EmailCallout = EmailNotice;

/** Reviewer feedback: a notice with each reason as a list item. */
export function EmailReasons({
  title,
  reasons,
  tone = "warning",
}: {
  title: ReactNode;
  reasons: readonly string[];
  tone?: CalloutTone;
}) {
  if (reasons.length === 0) return null;
  const t = callout[tone];
  return (
    <Section
      style={{
        backgroundColor: C.surface,
        border: `1px solid ${t.border}`,
        margin: `${space[2]}px 0 ${space[6]}px`,
        padding: `${space[4]}px ${space[5]}px ${space[2]}px`,
      }}
    >
      <Text
        style={{
          color: t.title,
          fontFamily: sans(),
          fontSize: text.sm.size,
          fontWeight: 600,
          lineHeight: `${text.sm.line}px`,
          margin: `0 0 ${space[2]}px`,
        }}
      >
        {tr(title)}
      </Text>
      {/* Reviewer reasons are written by staff: shown as given. */}
      <EmailList items={reasons} marker={t.border} spacing={0} translate={false} />
    </Section>
  );
}

/** A list with small square markers (reasons, changes to make). */
export function EmailList({
  items,
  marker = C.brand,
  spacing = space[4],
  translate = true,
}: {
  items: readonly ReactNode[];
  marker?: string;
  spacing?: number;
  /** Off for text someone wrote (it isn't in the catalogue). */
  translate?: boolean;
}) {
  return (
    <Section style={{ margin: `${space[1]}px 0 ${spacing}px` }}>
      {items.map((item, i) => (
        <Row key={i}>
          <Column style={{ verticalAlign: "top", width: 20, paddingTop: 10 }}>
            <div
              style={{ backgroundColor: marker, height: 6, width: 6, fontSize: 0, lineHeight: 0 }}
            >
              {" "}
            </div>
          </Column>
          <Column style={{ verticalAlign: "top" }}>
            <Text style={{ ...para("sm"), color: C.ink, margin: `0 0 ${space[2]}px` }}>
              {translate ? tr(item) : item}
            </Text>
          </Column>
        </Row>
      ))}
    </Section>
  );
}

/** Numbered steps: the number in the display serif in brand green, no box. */
export function EmailSteps({
  steps,
}: {
  steps: ReadonlyArray<{ title: ReactNode; body?: ReactNode }>;
}) {
  return (
    <Section style={{ margin: `${space[2]}px 0 ${space[6]}px` }}>
      {steps.map((step, i) => (
        <Row key={i}>
          <Column style={{ verticalAlign: "top", width: 40, paddingBottom: space[5] }}>
            <Text
              className="tx-brand"
              style={{
                color: C.brand,
                fontFamily: font.display,
                fontSize: text["2xl"].mobile,
                lineHeight: "26px",
                margin: 0,
              }}
            >
              {et.number(i + 1)}
            </Text>
          </Column>
          <Column style={{ verticalAlign: "top", paddingBottom: space[5] }}>
            <Text
              style={{
                color: C.ink,
                fontFamily: sans(),
                fontSize: text.base.size,
                fontWeight: 500,
                lineHeight: `${text.base.line}px`,
                margin: 0,
              }}
            >
              {tr(step.title)}
            </Text>
            {step.body && <Text style={{ ...para("sm"), margin: 0 }}>{tr(step.body)}</Text>}
          </Column>
        </Row>
      ))}
    </Section>
  );
}

/** A progress tracker: one bar per stage, filled up to the current one, names underneath. */
export function EmailProgress({
  stages,
  current,
  tone = "brand",
}: {
  stages: readonly string[];
  current: number;
  /** "muted" greys out the whole tracker (cancelled). */
  tone?: "brand" | "muted";
}) {
  const fill = tone === "brand" ? C.brand : C.inkSubtle;
  return (
    <Section style={{ margin: `${space[1]}px 0 ${space[6]}px` }}>
      <Row>
        {stages.map((stage, i) => {
          const reached = i <= current;
          return (
            <Column
              key={stage}
              style={{
                ...padEnd(i < stages.length - 1 ? 4 : 0),
                verticalAlign: "top",
                width: `${100 / stages.length}%`,
              }}
            >
              <div
                style={{
                  backgroundColor: reached ? fill : C.line,
                  fontSize: 0,
                  height: 3,
                  lineHeight: 0,
                }}
              >
                {" "}
              </div>
              <Text
                style={{
                  ...labelStyle(reached ? C.ink : C.inkSubtle),
                  fontWeight: i === current ? 600 : 500,
                  margin: `${space[2]}px 0 0`,
                }}
              >
                {et(stage)}
              </Text>
            </Column>
          );
        })}
      </Row>
    </Section>
  );
}

/** A status label, as the site's Badge: label text in the status colour. */
export function EmailStatusBadge({
  status,
  children,
}: {
  status: StatusTone;
  children: ReactNode;
}) {
  const t = TONES[status];
  return (
    <Text style={{ margin: `${space[6]}px 0 0` }}>
      <span
        style={{
          ...labelStyle(t.text),
          backgroundColor: t.background,
          border: `1px solid ${t.border}`,
          display: "inline-block",
          padding: `${space[1]}px ${space[2]}px`,
        }}
      >
        {tr(children)}
      </span>
    </Text>
  );
}

/** A reference shown large: gift card code, return number. */
export function EmailCode({
  label: caption,
  code,
  note,
}: {
  label: string;
  code: string;
  note?: ReactNode;
}) {
  return (
    <Section
      style={{
        backgroundColor: C.surface,
        border: `1px solid ${C.lineStrong}`,
        margin: `${space[2]}px 0 ${space[6]}px`,
        padding: `${space[5]}px`,
        textAlign: "center",
      }}
    >
      <Text style={labelStyle()}>{tr(caption)}</Text>
      <Text
        dir="ltr"
        style={{
          color: C.ink,
          fontFamily: font.mono,
          fontSize: 24,
          fontWeight: 600,
          letterSpacing: "0.12em",
          lineHeight: "32px",
          margin: `${space[2]}px 0 0`,
        }}
      >
        {code}
      </Text>
      {note && (
        <Text style={{ ...para("xs"), color: C.inkSubtle, margin: `${space[1]}px 0 0` }}>
          {tr(note)}
        </Text>
      )}
    </Section>
  );
}

/** A QR code with its caption, in a hairline frame. */
export function EmailQrCode({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <Section
      style={{
        backgroundColor: C.surface,
        border: `1px solid ${C.line}`,
        margin: `${space[1]}px 0 ${space[2]}px`,
        padding: space[5],
        textAlign: "center",
      }}
    >
      <Img
        src={src}
        width="160"
        height="160"
        alt={alt}
        style={{ display: "block", margin: "0 auto" }}
      />
      <Text style={{ ...labelStyle(), margin: `${space[3]}px 0 0` }}>{caption}</Text>
    </Section>
  );
}

/** One product line in an email. */
export interface EmailItem {
  name: string;
  detail: string;
  /** Left out when `detail` already says it. */
  quantity?: number;
  /** Formatted line total, when the email shows prices. */
  price?: string;
  /** Absolute URL of a product photo (shown as a 64×80 thumbnail). */
  imageUrl?: string;
  sku?: string;
}

/** A product row, as the site's product lists: thumbnail, name, details and price. */
export function ProductRow({ item }: { item: EmailItem }) {
  const meta = [
    item.detail,
    item.sku ? `SKU ${item.sku}` : "",
    item.quantity === undefined ? "" : et("Qty {quantity}", { quantity: item.quantity }),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Row style={{ borderBottom: `1px solid ${C.line}` }}>
      {item.imageUrl && (
        <Column
          style={{
            padding: `${space[4]}px 0`,
            ...padEnd(space[4]),
            verticalAlign: "top",
            width: 64,
          }}
        >
          <Img
            src={item.imageUrl}
            width="64"
            height="80"
            alt=""
            style={{ backgroundColor: C.surfaceMuted, display: "block", objectFit: "cover" }}
          />
        </Column>
      )}
      <Column style={{ padding: `${space[4]}px 0`, verticalAlign: "top" }}>
        <Text style={{ ...para(), color: C.ink, fontWeight: 500, margin: 0 }}>{item.name}</Text>
        <Text style={{ ...para("sm"), color: C.inkSubtle, margin: `${space[1] / 2}px 0 0` }}>
          {meta}
        </Text>
      </Column>
      {item.price && (
        <Column
          align={END()}
          style={{
            color: C.ink,
            fontFamily: sans(),
            fontSize: text.base.size,
            lineHeight: `${text.base.line}px`,
            padding: `${space[4]}px 0`,
            ...padStart(space[4]),
            verticalAlign: "top",
            whiteSpace: "nowrap",
          }}
        >
          {item.price}
        </Column>
      )}
    </Row>
  );
}

/** The items an email is about: a strong rule, then one ProductRow each. */
export function EmailItems({ items, title }: { items: readonly EmailItem[]; title?: string }) {
  if (items.length === 0) return null;
  return (
    <Section style={{ margin: `${space[2]}px 0 ${space[6]}px` }}>
      {title && <Text style={{ ...labelStyle(), margin: `0 0 ${space[3]}px` }}>{tr(title)}</Text>}
      <Section style={{ borderTop: `1px solid ${C.lineStrong}` }}>
        {items.map((item, i) => (
          <ProductRow key={item.name + item.detail + i} item={item} />
        ))}
      </Section>
    </Section>
  );
}

/** Label and value rows (amounts, tracking) in a panel, values at the end. */
export function EmailFacts({
  rows,
  total,
}: {
  /** Labels are copy (translated); values are data. */
  rows: ReadonlyArray<readonly [string, string]>;
  /** A final, emphasised row under a rule (an order total, a refund). */
  total?: readonly [string, string];
}) {
  if (rows.length === 0 && !total) return null;
  const cell: CSSProperties = {
    fontFamily: sans(),
    fontSize: text.sm.size,
    lineHeight: `${text.sm.line + 3}px`,
    padding: `${space[1]}px 0`,
    verticalAlign: "top",
  };
  return (
    <EmailPanel>
      {rows.map(([name, value]) => (
        <Row key={name}>
          <Column style={{ ...cell, ...padEnd(space[3]), color: C.inkSoft }}>{et(name)}</Column>
          <Column align={END()} style={{ ...cell, color: C.ink, fontWeight: 500 }}>
            {value}
          </Column>
        </Row>
      ))}
      {total && (
        <Row style={rows.length ? { borderTop: `1px solid ${C.line}` } : undefined}>
          <Column
            style={{
              ...cell,
              color: C.ink,
              fontSize: text.base.size,
              fontWeight: 600,
              paddingTop: rows.length ? space[3] : 0,
            }}
          >
            {et(total[0])}
          </Column>
          <Column
            align={END()}
            style={{
              color: C.ink,
              fontFamily: font.display,
              fontSize: 24,
              fontVariantNumeric: "lining-nums",
              lineHeight: "30px",
              paddingTop: rows.length ? space[2] : 0,
            }}
          >
            {total[1]}
          </Column>
        </Row>
      )}
    </EmailPanel>
  );
}

/** Same as EmailFacts; the name the design spec uses. */
export const InfoTable = EmailFacts;

/** Two details side by side (delivery, payment) that stack on phones. */
export function EmailInfoColumns({
  columns,
}: {
  columns: ReadonlyArray<{ label: string; value: string }>;
}) {
  return (
    <Section style={{ margin: `${space[2]}px 0 0` }}>
      <Row>
        {columns.map((c, i) => (
          <Column
            key={c.label}
            className="tx-stack"
            style={{
              ...padEnd(i < columns.length - 1 ? space[4] : 0),
              verticalAlign: "top",
              width: `${100 / columns.length}%`,
            }}
          >
            <Text style={{ ...labelStyle(), margin: `0 0 ${space[2]}px` }}>{et(c.label)}</Text>
            <Text style={{ ...para("sm"), color: C.ink, margin: 0 }}>{c.value}</Text>
          </Column>
        ))}
      </Row>
    </Section>
  );
}

/** A featured product: the photo, its name in the display serif, then a line about it. */
export function EmailProductFeature({
  href,
  imageUrl,
  name,
  children,
}: {
  href: string;
  imageUrl?: string;
  name: string;
  children: ReactNode;
}) {
  return (
    <Section style={{ margin: `${space[2]}px 0 0` }}>
      {imageUrl && (
        <Link href={href}>
          <Img
            src={imageUrl}
            width="520"
            alt={name}
            style={{
              backgroundColor: C.surfaceMuted,
              display: "block",
              height: "auto",
              maxWidth: "100%",
              width: "100%",
            }}
          />
        </Link>
      )}
      <Text
        className="tx-ink"
        style={{
          color: C.ink,
          fontFamily: display(),
          fontSize: text["2xl"].mobile,
          lineHeight: `${text["2xl"].mobileLine}px`,
          margin: `${space[5]}px 0 ${space[1]}px`,
        }}
      >
        {name}
      </Text>
      <Text style={{ ...para(), margin: 0 }}>{children}</Text>
    </Section>
  );
}

/** A personal message (a gift card note), set off with a brand rule on the start side. */
export function EmailQuote({ children, from }: { children: ReactNode; from?: string }) {
  return (
    <Text
      style={{
        [rtl() ? "borderRight" : "borderLeft"]: `2px solid ${C.brand}`,
        color: C.ink,
        fontFamily: display(),
        fontSize: 20,
        fontStyle: "italic",
        lineHeight: "30px",
        margin: `${space[2]}px 0 ${space[6]}px`,
        ...padStart(space[5]),
      }}
    >
      {children}
      {from && (
        <>
          <br />
          <span
            style={{
              color: C.inkSubtle,
              fontFamily: sans(),
              fontSize: text.sm.size,
              fontStyle: "normal",
            }}
          >
            — {from}
          </span>
        </>
      )}
    </Text>
  );
}

/** The gift card itself: brand green, the wordmark and the amount in the display serif. */
export function EmailGiftCard({
  brandName,
  amount,
  caption,
}: {
  brandName: string;
  /** Formatted amount. */
  amount: string;
  caption: string;
}) {
  return (
    <Section
      className="tx-brand-bg"
      style={{
        backgroundColor: C.brand,
        margin: `${space[2]}px 0 ${space[4]}px`,
        padding: `${space[6]}px ${space[8]}px`,
      }}
    >
      <Row>
        <Column>
          <Text
            style={{
              color: C.canvas,
              fontFamily: font.display,
              fontSize: 18,
              letterSpacing: wordmark.letterSpacing,
              lineHeight: "22px",
              margin: 0,
              textTransform: "uppercase",
            }}
          >
            {brandName}
          </Text>
        </Column>
        <Column align={END()}>
          <Text style={{ ...labelStyle(C.brandTint), lineHeight: "22px" }}>{tr(caption)}</Text>
        </Column>
      </Row>
      <Text
        className="tx-amount"
        style={{
          color: C.canvas,
          fontFamily: font.display,
          fontSize: text["4xl"].size,
          fontVariantNumeric: "lining-nums",
          lineHeight: `${text["4xl"].line}px`,
          margin: `${space[10]}px 0 0`,
        }}
      >
        {amount}
      </Text>
    </Section>
  );
}

/** A warm close for customer emails, in the display serif. */
export function EmailSignoff({ brandName }: { brandName: string }) {
  return (
    <Text
      style={{
        color: C.inkSoft,
        fontFamily: display(),
        fontSize: 20,
        fontStyle: "italic",
        lineHeight: "28px",
        margin: `${space[6]}px 0 0`,
      }}
    >
      {et("With care,")}
      <br />
      {et("The {brandName} team", { brandName })}
    </Text>
  );
}
