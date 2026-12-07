import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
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

/**
 * Email styles use literal values: mail clients can't read CSS variables. They
 * mirror the site's ATELIER tokens: limestone canvas, white card, ink text,
 * the military-green brand colour and sharp corners.
 */
export const EMAIL_COLORS = {
  ink: "#1a1a1a",
  /** Brand: military green (wordmark, buttons, accents). */
  brand: "#4b5320",
  brandStrong: "#3a4119",
  brandTint: "#eef0e4",
  soft: "#4a4744",
  subtle: "#6e6963",
  line: "#ddd7cf",
  canvas: "#faf8f5",
  muted: "#f1ede7",
  surface: "#ffffff",
  accent: "#6b5b45",
  sale: "#9a2a1f",
  success: "#2f5d3a",
  warning: "#8a6100",
} as const;

const C = EMAIL_COLORS;

/** Display serif with safe fallbacks (Gmail and Outlook ignore web fonts). */
export const EMAIL_DISPLAY = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
export const EMAIL_SANS =
  "Inter, 'Helvetica Neue', Helvetica, Arial, Tahoma, 'Segoe UI', 'Noto Sans Arabic', sans-serif";
const EMAIL_MONO = "'SFMono-Regular', Menlo, Consolas, 'Courier New', monospace";

/** Right to left (Arabic emails): amounts sit on the left, accent bars on the right. */
const rtl = () => et.locale === "ar";
const END = () => (rtl() ? "left" : "right");

/** A site link in the email's language (`/ar/…` for Arabic). */
const site = (path: string) =>
  new URL(localizePath(path, et.locale), clientEnv.NEXT_PUBLIC_SITE_URL).toString();

/** Who an email is for: sets the header tag, footer links and why they got it. */
export type EmailAudience = "customer" | "merchant" | "staff";

const AUDIENCES: Record<
  EmailAudience,
  { tag: string | null; links: ReadonlyArray<[string, string]>; reason: string }
> = {
  customer: {
    tag: null,
    links: [
      ["Help centre", "/help"],
      ["Track an order", "/orders/lookup"],
      ["Delivery", "/help/shipping"],
      ["Returns", "/help/returns"],
    ],
    reason: et("You're receiving this email about your account or an order."),
  },
  merchant: {
    tag: et("Merchant portal"),
    links: [
      ["Dashboard", "/merchant"],
      ["Orders", "/merchant/orders"],
      ["Products", "/merchant/products"],
      ["Shop settings", "/merchant/settings"],
    ],
    reason: et("You're receiving this email because you sell on the marketplace."),
  },
  staff: {
    tag: et("Back office"),
    links: [
      ["Back office", "/admin"],
      ["Merchants", "/admin/merchants"],
      ["Orders", "/admin/orders"],
    ],
    reason: et("An internal email for the team. Please don't forward it."),
  },
};

/**
 * Mobile tweaks for clients that read <style> (Apple Mail, iOS, Gmail apps).
 * Everything else gets the inline desktop styles, which still fit 360px.
 */
const RESPONSIVE_CSS = `
  @media only screen and (max-width: 600px) {
    .tx-shell { padding: 0 !important; }
    .tx-card { padding: 4px 22px 28px !important; }
    .tx-band { padding: 22px 22px !important; }
    .tx-h1 { font-size: 28px !important; line-height: 34px !important; }
    .tx-btn { display: block !important; text-align: center !important; }
    .tx-hide-sm { display: none !important; }
    .tx-amount { font-size: 40px !important; line-height: 44px !important; }
  }
  a { text-decoration-thickness: 1px; text-underline-offset: 2px; }
`;

/**
 * Shared email frame in Texora's look: a military-green band with the
 * widely-tracked serif wordmark (and a tag for merchant or staff mail), a
 * white card on limestone, then a footer with the right links for the
 * audience, support details and the address. Content goes in the card;
 * `footer` adds a line about this particular email above the support details.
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
  preview: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Shown for marketing-style alerts (back in stock, price drop). */
  unsubscribeUrl?: string;
  audience?: EmailAudience;
}) {
  const { tag, links, reason } = AUDIENCES[audience];
  return (
    <Html lang={et.locale === "ar" ? "ar-EG" : "en"} dir={et.locale === "ar" ? "rtl" : "ltr"}>
      <Head>
        {/* Web fonts where the client allows them (Apple Mail, iOS); others use the fallbacks. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- an email, not a Next.js page */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Inter:wght@400;500;600&display=swap"
        />
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
        <style>{RESPONSIVE_CSS}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: C.canvas,
          color: C.ink,
          fontFamily: EMAIL_SANS,
          margin: 0,
          padding: "32px 0 40px",
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <Container
          className="tx-shell"
          style={{ maxWidth: 600, margin: "0 auto", padding: "0 16px" }}
        >
          {/* Brand band */}
          <Section
            className="tx-band"
            style={{ backgroundColor: C.brand, padding: "26px 40px", textAlign: "center" }}
          >
            <Link href={site("/")} style={{ textDecoration: "none" }}>
              <Text
                style={{
                  fontFamily: EMAIL_DISPLAY,
                  fontSize: 26,
                  lineHeight: "30px",
                  color: C.canvas,
                  letterSpacing: "0.34em",
                  textTransform: "uppercase",
                  margin: "0 0 0 0.34em",
                }}
              >
                {brandName}
              </Text>
            </Link>
            {tag && (
              <Text
                style={{
                  color: C.brandTint,
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: "0.24em",
                  lineHeight: "14px",
                  margin: "10px 0 0",
                  textTransform: "uppercase",
                }}
              >
                {tag}
              </Text>
            )}
          </Section>

          {/* Card */}
          <Section
            className="tx-card"
            style={{
              backgroundColor: C.surface,
              borderLeft: `1px solid ${C.line}`,
              borderRight: `1px solid ${C.line}`,
              borderBottom: `1px solid ${C.line}`,
              padding: "8px 40px 36px",
            }}
          >
            {children}
          </Section>

          {/* Footer */}
          <Section style={{ padding: "28px 12px 0", textAlign: "center" }}>
            {footer && (
              <Text style={{ color: C.soft, fontSize: 13, lineHeight: "20px", margin: "0 0 16px" }}>
                {footer}
              </Text>
            )}
            <Text
              style={{
                color: C.accent,
                fontFamily: EMAIL_DISPLAY,
                fontSize: 17,
                fontStyle: "italic",
                lineHeight: "24px",
                margin: "0 0 14px",
              }}
            >
              {brand.tagline}
            </Text>
            <Text style={{ color: C.soft, fontSize: 12, lineHeight: "20px", margin: 0 }}>
              {et("Need a hand? Reply to this email or write to")}{" "}
              <Link href={`mailto:${brand.support.email}`} style={{ color: C.brand }}>
                {brand.support.email}
              </Link>
              <br />
              {brand.support.phone} · {brand.support.hours}
            </Text>
            <Text style={{ fontSize: 12, lineHeight: "20px", margin: "18px 0 0" }}>
              {links.map(([label, path], i) => (
                <span key={path}>
                  {i > 0 && <span style={{ color: C.line }}>{"   |   "}</span>}
                  <Link
                    href={site(path)}
                    style={{ color: C.ink, fontWeight: 500, textDecoration: "none" }}
                  >
                    {label}
                  </Link>
                </span>
              ))}
            </Text>
            <Hr style={{ borderTop: `1px solid ${C.line}`, margin: "20px auto 16px", width: 48 }} />
            <Text style={{ color: C.subtle, fontSize: 11, lineHeight: "18px", margin: 0 }}>
              {reason}
              <br />
              {et("{brandName} · Cairo, Egypt", { brandName: brandName })}
            </Text>
            {unsubscribeUrl && (
              <Text style={{ fontSize: 11, lineHeight: "18px", margin: "8px 0 0" }}>
                <Link href={unsubscribeUrl} style={{ color: C.subtle }}>
                  {et("Stop these emails")}
                </Link>
              </Text>
            )}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** Small tracked capitals above a headline, naming what the email is about. */
export function EmailEyebrow({
  children,
  color = C.brand,
}: {
  children: ReactNode;
  color?: string;
}) {
  return (
    <Text
      style={{
        color,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.2em",
        lineHeight: "16px",
        margin: "28px 0 0",
        textTransform: "uppercase",
      }}
    >
      {children}
    </Text>
  );
}

/** Email headline in the display serif, with an optional eyebrow above it. */
export function EmailHeading({ children, eyebrow }: { children: ReactNode; eyebrow?: ReactNode }) {
  return (
    <>
      {eyebrow && <EmailEyebrow>{eyebrow}</EmailEyebrow>}
      <Heading
        as="h1"
        className="tx-h1"
        style={{
          fontFamily: EMAIL_DISPLAY,
          fontWeight: 400,
          fontSize: 34,
          lineHeight: "40px",
          color: C.ink,
          margin: eyebrow ? "8px 0 16px" : "32px 0 16px",
        }}
      >
        {children}
      </Heading>
    </>
  );
}

/** A smaller serif heading for a section inside the card. */
export function EmailSubheading({ children }: { children: ReactNode }) {
  return (
    <Heading
      as="h2"
      style={{
        color: C.ink,
        fontFamily: EMAIL_DISPLAY,
        fontSize: 22,
        fontWeight: 400,
        lineHeight: "28px",
        margin: "28px 0 10px",
      }}
    >
      {children}
    </Heading>
  );
}

/** Email body paragraph. */
export function EmailText({ children, small }: { children: ReactNode; small?: boolean }) {
  return (
    <Text
      style={{
        color: C.soft,
        fontSize: small ? 13 : 15,
        lineHeight: small ? "21px" : "25px",
        margin: "0 0 16px",
      }}
    >
      {children}
    </Text>
  );
}

/**
 * Call to action. Primary is a solid military-green block; secondary is an
 * outline. React Email's Button pads correctly in Outlook as well.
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
    <Section style={{ margin: "28px 0 24px" }}>
      <Button
        href={href}
        className="tx-btn"
        style={{
          backgroundColor: primary ? C.brand : C.surface,
          border: `1px solid ${C.brand}`,
          color: primary ? "#ffffff" : C.brand,
          display: "inline-block",
          fontFamily: EMAIL_SANS,
          fontSize: 13,
          fontWeight: 600,
          letterSpacing: "0.14em",
          lineHeight: "18px",
          padding: "16px 32px",
          textDecoration: "none",
          textTransform: "uppercase",
        }}
      >
        {children}
      </Button>
    </Section>
  );
}

/** For one-time links (verify, reset, invite): the raw URL in case the button doesn't work. */
export function EmailLinkFallback({ href }: { href: string }) {
  return (
    <Text style={{ color: C.subtle, fontSize: 12, lineHeight: "19px", margin: "0 0 20px" }}>
      {et("Button not working? Copy this link into your browser:")}
      <br />
      <Link href={href} style={{ color: C.brand, wordBreak: "break-all" }}>
        {href}
      </Link>
    </Text>
  );
}

/** A thin rule between sections of the card. */
export function EmailDivider({ spacing = 24 }: { spacing?: number }) {
  return <Hr style={{ borderTop: `1px solid ${C.line}`, margin: `${spacing}px 0` }} />;
}

/** A limestone panel that groups related details. */
export function EmailPanel({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <Section
      style={{ backgroundColor: C.muted, margin: "8px 0 20px", padding: "18px 22px", ...style }}
    >
      {children}
    </Section>
  );
}

const NOTICE_TONES = {
  info: { bar: C.brand, background: C.brandTint, title: C.brandStrong },
  success: { bar: C.success, background: "#e8f0ea", title: C.success },
  warning: { bar: C.warning, background: "#faf3e2", title: C.warning },
  danger: { bar: C.sale, background: "#f8ebe9", title: C.sale },
} as const;

/** A tinted note with a coloured edge: what to do next, a warning, or a security tip. */
export function EmailNotice({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof NOTICE_TONES;
  title?: ReactNode;
  children: ReactNode;
}) {
  const t = NOTICE_TONES[tone];
  return (
    <Section
      style={{
        backgroundColor: t.background,
        [rtl() ? "borderRight" : "borderLeft"]: `3px solid ${t.bar}`,
        margin: "8px 0 20px",
        padding: "14px 18px",
      }}
    >
      {title && (
        <Text
          style={{
            color: t.title,
            fontSize: 14,
            fontWeight: 600,
            lineHeight: "20px",
            margin: "0 0 4px",
          }}
        >
          {title}
        </Text>
      )}
      <Text style={{ color: C.ink, fontSize: 14, lineHeight: "22px", margin: 0 }}>{children}</Text>
    </Section>
  );
}

/** Reviewer feedback in a tinted panel: a title, then each reason as a list item. */
export function EmailReasons({
  title,
  reasons,
  tone = "warning",
}: {
  title: ReactNode;
  reasons: readonly string[];
  tone?: keyof typeof NOTICE_TONES;
}) {
  if (reasons.length === 0) return null;
  const t = NOTICE_TONES[tone];
  return (
    <Section
      style={{
        backgroundColor: t.background,
        [rtl() ? "borderRight" : "borderLeft"]: `3px solid ${t.bar}`,
        margin: "8px 0 20px",
        padding: "14px 18px 6px",
      }}
    >
      <Text
        style={{
          color: t.title,
          fontSize: 14,
          fontWeight: 600,
          lineHeight: "20px",
          margin: "0 0 8px",
        }}
      >
        {title}
      </Text>
      <EmailList items={reasons} marker={t.bar} spacing={0} />
    </Section>
  );
}

/** A list with small square green markers (reasons, changes to make). */
export function EmailList({
  items,
  marker = C.brand,
  spacing = 18,
}: {
  items: readonly ReactNode[];
  marker?: string;
  spacing?: number;
}) {
  return (
    <Section style={{ margin: `4px 0 ${spacing}px` }}>
      {items.map((item, i) => (
        <Row key={i}>
          <Column style={{ verticalAlign: "top", width: 22, paddingTop: 9 }}>
            <div
              style={{ backgroundColor: marker, height: 6, width: 6, fontSize: 0, lineHeight: 0 }}
            >
              {et(" ")}
            </div>
          </Column>
          <Column style={{ verticalAlign: "top" }}>
            <Text style={{ color: C.ink, fontSize: 14, lineHeight: "22px", margin: "0 0 8px" }}>
              {item}
            </Text>
          </Column>
        </Row>
      ))}
    </Section>
  );
}

/** Numbered steps with square markers: how a return works, what happens next. */
export function EmailSteps({
  steps,
}: {
  steps: ReadonlyArray<{ title: ReactNode; body?: ReactNode }>;
}) {
  return (
    <Section style={{ margin: "8px 0 20px" }}>
      {steps.map((step, i) => (
        <Row key={i}>
          <Column style={{ verticalAlign: "top", width: 44, paddingBottom: 14 }}>
            <Text
              style={{
                border: `1px solid ${C.brand}`,
                color: C.brand,
                fontFamily: EMAIL_SANS,
                fontSize: 13,
                fontWeight: 600,
                height: 26,
                lineHeight: "26px",
                margin: 0,
                textAlign: "center",
                width: 28,
              }}
            >
              {i + 1}
            </Text>
          </Column>
          <Column style={{ verticalAlign: "top", paddingBottom: 14 }}>
            <Text
              style={{
                color: C.ink,
                fontSize: 14,
                fontWeight: 600,
                lineHeight: "20px",
                margin: "3px 0 2px",
              }}
            >
              {step.title}
            </Text>
            {step.body && (
              <Text style={{ color: C.soft, fontSize: 14, lineHeight: "21px", margin: 0 }}>
                {step.body}
              </Text>
            )}
          </Column>
        </Row>
      ))}
    </Section>
  );
}

/**
 * A progress tracker: one bar per stage, filled up to the current one, with
 * the stage names underneath (order: placed, shipped, delivered).
 */
export function EmailProgress({
  stages,
  current,
  tone = "brand",
}: {
  stages: readonly string[];
  /** Index of the stage reached. */
  current: number;
  /** "muted" greys out the whole tracker (cancelled). */
  tone?: "brand" | "muted";
}) {
  const fill = tone === "brand" ? C.brand : C.subtle;
  return (
    <Section style={{ margin: "4px 0 24px" }}>
      <Row>
        {stages.map((stage, i) => {
          const reached = i <= current;
          return (
            <Column
              key={stage}
              style={{
                [rtl() ? "paddingLeft" : "paddingRight"]: i < stages.length - 1 ? 4 : 0,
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
                {et(" ")}
              </div>
              <Text
                style={{
                  color: reached ? C.ink : C.subtle,
                  fontSize: 11,
                  fontWeight: i === current ? 600 : 400,
                  letterSpacing: "0.06em",
                  lineHeight: "16px",
                  margin: "8px 0 0",
                  textTransform: "uppercase",
                }}
              >
                {stage}
              </Text>
            </Column>
          );
        })}
      </Row>
    </Section>
  );
}

/** A reference shown large in a dashed box: gift card code, return number. */
export function EmailCode({
  label,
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
        border: `1px dashed ${C.brand}`,
        margin: "8px 0 20px",
        padding: "18px 20px",
        textAlign: "center",
      }}
    >
      <Text
        style={{
          color: C.subtle,
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.18em",
          lineHeight: "16px",
          margin: 0,
          textTransform: "uppercase",
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: C.ink,
          fontFamily: EMAIL_MONO,
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: "0.12em",
          lineHeight: "30px",
          margin: "8px 0 0",
        }}
      >
        {code}
      </Text>
      {note && (
        <Text style={{ color: C.subtle, fontSize: 12, lineHeight: "18px", margin: "6px 0 0" }}>
          {note}
        </Text>
      )}
    </Section>
  );
}

/** One product line in an email: name, colour and size, quantity, and an optional price. */
export interface EmailItem {
  name: string;
  detail: string;
  /** Left out when `detail` already says it. */
  quantity?: number;
  /** Formatted line total, when the email shows prices. */
  price?: string;
}

/** The items an email is about, as a list between fine rules. */
export function EmailItems({ items, title }: { items: readonly EmailItem[]; title?: string }) {
  if (items.length === 0) return null;
  return (
    <Section style={{ margin: "8px 0 20px" }}>
      {title && (
        <Text
          style={{
            color: C.subtle,
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.18em",
            lineHeight: "16px",
            margin: "0 0 10px",
            textTransform: "uppercase",
          }}
        >
          {title}
        </Text>
      )}
      <Hr style={{ borderTop: `1px solid ${C.ink}`, margin: 0 }} />
      {items.map((item, i) => (
        <Row key={item.name + item.detail + i} style={{ borderBottom: `1px solid ${C.line}` }}>
          <Column style={{ padding: "14px 0", verticalAlign: "top" }}>
            <Text
              style={{ color: C.ink, fontSize: 15, fontWeight: 500, lineHeight: "22px", margin: 0 }}
            >
              {item.name}
            </Text>
            <Text style={{ color: C.subtle, fontSize: 13, lineHeight: "20px", margin: "2px 0 0" }}>
              {[item.detail, item.quantity === undefined ? "" : `Qty ${item.quantity}`]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </Column>
          {item.price && (
            <Column
              align={END()}
              style={{
                color: C.ink,
                fontSize: 14,
                padding: "14px 0 14px 16px",
                verticalAlign: "top",
                whiteSpace: "nowrap",
              }}
            >
              {item.price}
            </Column>
          )}
        </Row>
      ))}
    </Section>
  );
}

/** Label and value rows (amounts, tracking) in a limestone panel, values on the right. */
export function EmailFacts({
  rows,
  total,
}: {
  rows: ReadonlyArray<readonly [string, string]>;
  /** A final, emphasised row under a rule (an order total, a refund). */
  total?: readonly [string, string];
}) {
  if (rows.length === 0 && !total) return null;
  return (
    <EmailPanel>
      {rows.map(([label, value]) => (
        <Row key={label}>
          <Column
            style={{
              color: C.soft,
              fontSize: 14,
              lineHeight: "22px",
              padding: "4px 12px 4px 0",
              verticalAlign: "top",
            }}
          >
            {label}
          </Column>
          <Column
            align={END()}
            style={{
              color: C.ink,
              fontSize: 14,
              fontWeight: 500,
              lineHeight: "22px",
              padding: "4px 0",
              verticalAlign: "top",
            }}
          >
            {value}
          </Column>
        </Row>
      ))}
      {total && (
        <>
          <Hr
            style={{ borderTop: `1px solid ${C.line}`, margin: rows.length ? "10px 0 8px" : 0 }}
          />
          <Row>
            <Column style={{ color: C.ink, fontSize: 15, fontWeight: 600, lineHeight: "24px" }}>
              {total[0]}
            </Column>
            <Column
              align={END()}
              style={{
                color: C.ink,
                fontFamily: EMAIL_DISPLAY,
                fontSize: 24,
                fontVariantNumeric: "lining-nums",
                lineHeight: "28px",
              }}
            >
              {total[1]}
            </Column>
          </Row>
        </>
      )}
    </EmailPanel>
  );
}

/** A warm close for customer emails, in the display serif. */
export function EmailSignoff({ brandName, from = "team" }: { brandName: string; from?: string }) {
  return (
    <Text
      style={{
        color: C.soft,
        fontFamily: EMAIL_DISPLAY,
        fontSize: 18,
        fontStyle: "italic",
        lineHeight: "26px",
        margin: "24px 0 0",
      }}
    >
      {et("With care,")}
      <br />
      {et("The")} {brandName} {from}
    </Text>
  );
}
