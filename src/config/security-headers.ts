/**
 * Security headers for every response (spec 10). The Content Security Policy
 * has no nonces, which would force every page to render per request and rule
 * out Partial Prerendering. Inline scripts are therefore allowed, but every
 * other source is limited to this site plus what Firebase (direct uploads)
 * needs. Online payments happen on Paymob's own hosted page (a full-page
 * redirect), so no payment scripts or frames are allowed here at all. Google
 * Tag Manager's hosts are added only when a container is configured.
 * Pure, so it is unit tested.
 */
export interface SecurityHeaderOptions {
  /** Development server: allows eval (React refresh) and websocket HMR. */
  dev: boolean;
  /** HTTPS deployment: adds HSTS and upgrades stray http requests. */
  https: boolean;
  /** Automated tests: the local Firebase emulators must be reachable. */
  emulators: boolean;
  /** Test deployment: tells crawlers not to index anything. */
  staging: boolean;
  /**
   * A Google Tag Manager container is configured: its script and Google
   * Analytics' endpoints are allowed (they still only load after consent).
   */
  googleTag?: boolean;
}

/** Google Tag Manager and GA4, per Google's CSP guide. */
const GOOGLE_TAG = {
  script: ["https://*.googletagmanager.com"],
  img: ["https://*.google-analytics.com", "https://*.googletagmanager.com"],
  connect: [
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    "https://*.googletagmanager.com",
  ],
};

export function contentSecurityPolicy({
  dev,
  https,
  emulators,
  googleTag = false,
}: SecurityHeaderOptions): string {
  const google = (sources: string[]) => (googleTag ? sources : []);
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
      ...google(GOOGLE_TAG.script),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...google(GOOGLE_TAG.img)],
    "font-src": ["'self'"],
    "media-src": ["'self'", "blob:"],
    "connect-src": [
      "'self'",
      "https://*.googleapis.com",
      ...google(GOOGLE_TAG.connect),
      ...(emulators ? ["http://127.0.0.1:*", "http://localhost:*"] : []),
      ...(dev ? ["ws:"] : []),
    ],
    "frame-src": ["'none'"],
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const policy = Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`);
  if (https) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export function securityHeaders(
  options: SecurityHeaderOptions,
): Array<{ key: string; value: string }> {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(self), payment=()",
    },
    ...(options.https
      ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
      : []),
    ...(options.staging ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
  ];
}
