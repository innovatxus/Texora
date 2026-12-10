/**
 * Every cookie and browser-storage key Texora uses, in one place. The consent
 * banner, the cookie policy and the storage layer all read from here, so what
 * we tell visitors always matches what the code does.
 *
 * To add one: give it an entry below (name prefixed `tx_`, a category, a
 * lifetime and a plain-language purpose), then read and write it through
 * `lib/storage`. Anything outside "necessary" is only stored with consent.
 */

export const CONSENT_CATEGORIES = [
  "necessary",
  "functional",
  "personalization",
  "analytics",
  "marketing",
] as const;
export type ConsentCategory = (typeof CONSENT_CATEGORIES)[number];
/** Categories a visitor can switch on or off. */
export type OptionalCategory = Exclude<ConsentCategory, "necessary">;
export const OPTIONAL_CATEGORIES = CONSENT_CATEGORIES.filter(
  (c): c is OptionalCategory => c !== "necessary",
);

export const CATEGORY_INFO: Readonly<
  Record<ConsentCategory, { label: string; description: string }>
> = {
  necessary: {
    label: "Necessary",
    description:
      "Keep you signed in, hold your bag and checkout, and remember your cookie choices. Always on.",
  },
  functional: {
    label: "Functional",
    description:
      "Remember settings such as how many products show per row, and when you last saw our newsletter offer.",
  },
  personalization: {
    label: "Personalisation",
    description:
      "Remember products you've viewed, your recent searches and the categories you visit, to show you more relevant items and help you pick up where you left off. If you're signed in, this history is kept with your account.",
  },
  analytics: {
    label: "Analytics",
    description: "Help us understand how the site is used so we can improve it.",
  },
  marketing: {
    label: "Marketing",
    description: "Let us measure campaigns and show relevant offers elsewhere.",
  },
};

const DAY = 60 * 60 * 24;

/** How a key written before this registry existed is read once and moved. */
export type LegacyFormat = "zustand" | "json" | "raw";

interface BaseEntry {
  /** The name stored in the browser (a prefix when `family` is set). */
  name: string;
  category: ConsentCategory;
  /** What it does, in plain language (shown on the cookie policy). */
  purpose: string;
  /** Who sets it: Texora (first party) or a named third party. */
  provider: string;
  /** Lifetime in seconds; null lasts until the browser (or tab) session ends. */
  maxAgeSeconds: number | null;
}

export interface CookieEntry extends BaseEntry {
  kind: "cookie";
  /** Unreadable by page scripts. */
  httpOnly: boolean;
  path: string;
}

export interface StorageEntry extends BaseEntry {
  kind: "local" | "session";
  /** One key per id, named `name` + id (e.g. one per order). */
  family?: true;
  /** Largest value kept, in characters of JSON. */
  maxBytes: number;
  legacy?: { name: string; format: LegacyFormat };
}

/** Third-party scripts that may be connected (each is off until configured). */
export type ThirdParty = "googleTag";

/** A cookie a third-party script sets on our domain, once it is allowed to load. */
export interface ThirdPartyCookieEntry extends BaseEntry {
  kind: "cookie";
  httpOnly: false;
  path: "/";
  /** The script that sets it; listed only while that script is configured. */
  source: ThirdParty;
  /** `name` is a prefix (one cookie per property, e.g. `_ga_ABC123`). */
  family?: true;
}

export type RegistryEntry = CookieEntry | StorageEntry | ThirdPartyCookieEntry;

export const COOKIES = {
  session: {
    kind: "cookie",
    name: "__session",
    category: "necessary",
    purpose: "Keeps you signed in. Contains a signed token, never your password.",
    provider: "Texora",
    maxAgeSeconds: 5 * DAY,
    httpOnly: true,
    path: "/",
  },
  consent: {
    kind: "cookie",
    name: "tx_consent",
    category: "necessary",
    purpose: "Remembers your cookie choices and when you made them.",
    provider: "Texora",
    // Six months, then we ask again (CNIL's recommended interval).
    maxAgeSeconds: 180 * DAY,
    httpOnly: false,
    path: "/",
  },
  language: {
    kind: "cookie",
    name: "tx_lang",
    category: "necessary",
    purpose: "Remembers the language you chose for the site: English or Arabic.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    httpOnly: true,
    path: "/",
  },
  visitorId: {
    kind: "cookie",
    name: "tx_vid",
    category: "personalization",
    purpose:
      "A random id for this browser, so what you've viewed here can be added to your account when you sign in. Contains nothing about you.",
    provider: "Texora",
    maxAgeSeconds: 180 * DAY,
    httpOnly: true,
    path: "/",
  },
  activeShop: {
    kind: "cookie",
    name: "tx_shop",
    category: "necessary",
    purpose: "Merchants only: remembers which of your shops you're managing.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    httpOnly: true,
    path: "/merchant",
  },
} as const satisfies Record<string, CookieEntry>;

export const STORAGE = {
  bag: {
    kind: "local",
    name: "tx_bag",
    category: "necessary",
    purpose: "Holds the items in your bag until you check out.",
    provider: "Texora",
    maxAgeSeconds: 90 * DAY,
    maxBytes: 64_000,
    legacy: { name: "texora-bag", format: "zustand" },
  },
  wishlist: {
    kind: "local",
    name: "tx_wishlist",
    category: "necessary",
    purpose: "Holds the items you've saved to your wishlist.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    maxBytes: 64_000,
    legacy: { name: "texora-wishlist", format: "zustand" },
  },
  syncedAccount: {
    kind: "local",
    name: "tx_synced_uid",
    category: "necessary",
    purpose: "Remembers which account this device's bag and wishlist were merged into.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    maxBytes: 200,
    legacy: { name: "texora-synced-uid", format: "raw" },
  },
  helpfulVotes: {
    kind: "local",
    name: "tx_helpful_votes",
    category: "necessary",
    purpose: "Remembers which reviews you marked helpful, so each counts once.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    maxBytes: 16_000,
    legacy: { name: "texora-helpful-votes", format: "json" },
  },
  checkout: {
    kind: "session",
    name: "tx_checkout",
    category: "necessary",
    purpose:
      "Keeps your delivery and payment choices if you refresh the checkout, never your email or address. Cleared when you close the tab.",
    provider: "Texora",
    maxAgeSeconds: null,
    maxBytes: 16_000,
    legacy: { name: "texora-checkout", format: "zustand" },
  },
  paymentLink: {
    kind: "session",
    name: "tx_pay_",
    family: true,
    category: "necessary",
    purpose: "Holds the link to finish a card payment in this tab.",
    provider: "Texora",
    maxAgeSeconds: null,
    maxBytes: 2_000,
    legacy: { name: "texora-pay-", format: "raw" },
  },
  announcementsDismissed: {
    kind: "session",
    name: "tx_announcements_dismissed",
    category: "necessary",
    purpose: "Keeps the announcement bar closed after you close it, until you close the tab.",
    provider: "Texora",
    maxAgeSeconds: null,
    maxBytes: 100,
    legacy: { name: "texora-announcements-dismissed", format: "raw" },
  },
  preferences: {
    kind: "local",
    name: "tx_preferences",
    category: "necessary",
    purpose:
      "Signed-in shoppers: a copy of the fit and sizes saved to your account, so product pages pre-select them. Cleared when you sign out.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    maxBytes: 4_000,
    legacy: { name: "texora-preferences", format: "zustand" },
  },
  merchantPromoSeen: {
    kind: "session",
    name: "tx_merchant_promo_seen",
    category: "necessary",
    purpose: "Shows the merchant offer once per visit, not on every page.",
    provider: "Texora",
    maxAgeSeconds: null,
    maxBytes: 100,
    legacy: { name: "texora-merchant-promo-seen", format: "raw" },
  },
  installTipSeen: {
    kind: "local",
    name: "tx_install_tip_seen",
    category: "necessary",
    purpose:
      "Remembers that you closed the tip to add Texora to your home screen, so it stays away for 30 days.",
    provider: "Texora",
    maxAgeSeconds: 30 * DAY,
    maxBytes: 100,
  },
  gridDesktop: {
    kind: "local",
    name: "tx_grid_desktop",
    category: "functional",
    purpose: "Remembers how many products show per row on larger screens.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    maxBytes: 100,
    legacy: { name: "texora-grid-desktop", format: "raw" },
  },
  gridMobile: {
    kind: "local",
    name: "tx_grid_mobile",
    category: "functional",
    purpose: "Remembers how many products show per row on phones.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    maxBytes: 100,
    legacy: { name: "texora-grid-mobile", format: "raw" },
  },
  signupSeen: {
    kind: "local",
    name: "tx_signup_seen",
    category: "functional",
    purpose: "Shows the newsletter offer at most once every two weeks.",
    provider: "Texora",
    maxAgeSeconds: 365 * DAY,
    maxBytes: 100,
    legacy: { name: "texora-signup-seen", format: "raw" },
  },
  recentlyViewed: {
    kind: "local",
    name: "tx_recently_viewed",
    category: "personalization",
    purpose: 'Remembers products you\'ve viewed, for the "Recently viewed" row.',
    provider: "Texora",
    maxAgeSeconds: 90 * DAY,
    maxBytes: 16_000,
    legacy: { name: "texora-recently-viewed", format: "zustand" },
  },
  recentSearches: {
    kind: "local",
    name: "tx_recent_searches",
    category: "personalization",
    purpose: "Remembers your recent searches and the filters you used, to suggest them again.",
    provider: "Texora",
    maxAgeSeconds: 90 * DAY,
    maxBytes: 12_000,
    legacy: { name: "texora-recent-searches", format: "json" },
  },
  recentCategories: {
    kind: "local",
    name: "tx_recent_categories",
    category: "personalization",
    purpose: "Remembers which categories you visit most, to show them first.",
    provider: "Texora",
    maxAgeSeconds: 90 * DAY,
    maxBytes: 8_000,
  },
  trackedEvents: {
    kind: "session",
    name: "tx_tracked_",
    family: true,
    category: "analytics",
    purpose: "Stops a purchase being counted twice if you reload the confirmation page.",
    provider: "Texora",
    maxAgeSeconds: null,
    maxBytes: 100,
    legacy: { name: "texora-tracked-", format: "raw" },
  },
} as const satisfies Record<string, StorageEntry>;

export type CookieId = keyof typeof COOKIES;
export type StorageId = keyof typeof STORAGE;
/** Cookies page scripts may read and write (not httpOnly). */
export type ClientCookieId = {
  [K in CookieId]: (typeof COOKIES)[K]["httpOnly"] extends false ? K : never;
}[CookieId];
/** Keys that hold one value each (not a per-id family). */
export type SingleStorageId = {
  [K in StorageId]: (typeof STORAGE)[K] extends { family: true } ? never : K;
}[StorageId];
export type FamilyStorageId = Exclude<StorageId, SingleStorageId>;

/**
 * Cookies Google's tags set when Google Tag Manager is connected and allowed.
 * Lifetimes are Google's own (browsers may cap them at 400 days). Deleted from
 * the browser when the visitor turns their category off.
 */
export const THIRD_PARTY_COOKIES: readonly ThirdPartyCookieEntry[] = [
  {
    kind: "cookie",
    name: "_ga",
    category: "analytics",
    purpose: "Google Analytics: tells visits from the same browser apart, with a random id.",
    provider: "Google",
    maxAgeSeconds: 730 * DAY,
    httpOnly: false,
    path: "/",
    source: "googleTag",
  },
  {
    kind: "cookie",
    name: "_ga_",
    family: true,
    category: "analytics",
    purpose: "Google Analytics: keeps track of the current visit.",
    provider: "Google",
    maxAgeSeconds: 730 * DAY,
    httpOnly: false,
    path: "/",
    source: "googleTag",
  },
  {
    kind: "cookie",
    name: "_gcl_au",
    category: "marketing",
    purpose: "Google Ads: measures which ads led to a visit or an order.",
    provider: "Google",
    maxAgeSeconds: 90 * DAY,
    httpOnly: false,
    path: "/",
    source: "googleTag",
  },
];

/**
 * When the registry (and so the cookie policy) last changed, shown on the
 * policy. A test fails if an entry changes without this date moving on.
 */
export const REGISTRY_UPDATED = "2026-12-10";

/** Every first-party entry, for the cookie policy and the preferences centre. */
export const REGISTRY: readonly RegistryEntry[] = [
  ...Object.values(COOKIES),
  ...Object.values(STORAGE),
];

/** Entries in a category, including those of the third-party scripts that are connected. */
export function entriesIn(
  category: ConsentCategory,
  thirdParties: readonly ThirdParty[] = [],
): RegistryEntry[] {
  return [
    ...REGISTRY,
    ...THIRD_PARTY_COOKIES.filter((entry) => thirdParties.includes(entry.source)),
  ].filter((entry) => entry.category === category);
}
