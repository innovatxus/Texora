import { z } from "zod";

/**
 * Environment schemas. Kept free of `process.env` access so they can be unit
 * tested and shared between the client and server entry points.
 */

/** Optional settings where an empty `KEY=` line means "not set". */
const blankIsUnset = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

/** Public environment variables (safe in the browser bundle). */
export const clientEnvSchema = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url(),
    NEXT_PUBLIC_FIREBASE_API_KEY: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_APP_ID: z.string().min(1),
    /** Automated tests only (tests/emulator.env), and only with a demo- project. */
    NEXT_PUBLIC_USE_FIREBASE_EMULATORS: z.stringbool().default(false),
    NEXT_PUBLIC_FIREBASE_EMULATOR_HOST: z.string().min(1).default("127.0.0.1"),
    /**
     * Google Tag Manager container (GA4 and ads tags live inside it). Unset:
     * no Google script is ever loaded. Set: it loads only after the visitor
     * allows analytics or marketing, with Consent Mode v2.
     */
    NEXT_PUBLIC_GTM_ID: blankIsUnset(
      z.string().regex(/^GTM-[A-Z0-9]{4,12}$/, "Expected GTM-XXXXXXX"),
    ),
  })
  .refine(
    (env) =>
      !env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS ||
      env.NEXT_PUBLIC_FIREBASE_PROJECT_ID.startsWith("demo-"),
    {
      path: ["NEXT_PUBLIC_USE_FIREBASE_EMULATORS"],
      message: "Emulators are for automated tests with a demo- project; turn this off",
    },
  );

export type ClientEnv = z.infer<typeof clientEnvSchema>;

const serviceAccountSchema = z.object({
  project_id: z.string().min(1),
  client_email: z.email(),
  private_key: z.string().min(1),
});

export type ServiceAccount = z.infer<typeof serviceAccountSchema>;

/** Server-only environment variables; some are required in production. */
export const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    FIREBASE_PROJECT_ID: z.string().min(1),
    FIREBASE_STORAGE_BUCKET: z.string().min(1),
    /** Base64-encoded service-account JSON. Required unless using emulators; blank means unset. */
    FIREBASE_SERVICE_ACCOUNT: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z
        .string()
        .transform((value, ctx) => {
          try {
            const json: unknown = JSON.parse(Buffer.from(value, "base64").toString("utf8"));
            return serviceAccountSchema.parse(json);
          } catch {
            ctx.addIssue({
              code: "custom",
              message: "FIREBASE_SERVICE_ACCOUNT must be base64-encoded service-account JSON",
            });
            return z.NEVER;
          }
        })
        .optional(),
    ),
    USE_FIREBASE_EMULATORS: z.stringbool().default(false),
    FIRESTORE_EMULATOR_HOST: z.string().min(1).optional(),
    FIREBASE_AUTH_EMULATOR_HOST: z.string().min(1).optional(),
    FIREBASE_STORAGE_EMULATOR_HOST: z.string().min(1).optional(),
    /** Serves the internal /styleguide route. Never enable on a public deployment. */
    ENABLE_STYLEGUIDE: z.stringbool().default(false),
    /** Signs guest order-confirmation links. At least 32 random characters. */
    ORDER_TOKEN_SECRET: z.string().min(32),
    /**
     * Card and wallet payments through Paymob (Egypt). Omit the secret key to
     * offer only Cash on Delivery. Blank values count as unset.
     */
    PAYMOB_SECRET_KEY: blankIsUnset(z.string().min(16)),
    PAYMOB_PUBLIC_KEY: blankIsUnset(z.string().min(16)),
    /** Verifies the HMAC on Paymob's transaction callbacks. */
    PAYMOB_HMAC_SECRET: blankIsUnset(z.string().min(16)),
    /** Payment integration ids to offer (card, mobile wallet…), comma separated. */
    PAYMOB_INTEGRATION_IDS: blankIsUnset(
      z
        .string()
        .regex(/^\d+(\s*,\s*\d+)*$/, "Comma-separated Paymob integration ids, e.g. 123456,234567")
        .transform((v) => v.split(",").map((id) => Number(id.trim()))),
    ),
    PAYMOB_API_BASE: z.url().default("https://accept.paymob.com"),
    /** Transactional email via Resend; without it, mail goes to the Firestore outbox (dev only). */
    RESEND_API_KEY: z.string().startsWith("re_").optional(),
    EMAIL_FROM: z.string().min(3).default("Texora <orders@texora.test>"),
    /**
     * A test deployment of a production build: search engines are told not to
     * index anything, and without RESEND_API_KEY emails go to the Firestore
     * outbox instead of failing the start-up check.
     */
    STAGING: z.stringbool().default(false),
    /** Shared secret for scheduled maintenance calls (reservation release). */
    CRON_SECRET: z.string().min(32).optional(),
  })
  .superRefine((env, ctx) => {
    if (env.USE_FIREBASE_EMULATORS) {
      // Emulators are for the automated tests only, and only with offline demo projects.
      if (!env.FIREBASE_PROJECT_ID.startsWith("demo-")) {
        ctx.addIssue({
          code: "custom",
          path: ["USE_FIREBASE_EMULATORS"],
          message: "Emulators are for automated tests with a demo- project; turn this off",
        });
      }
      for (const key of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"] as const) {
        if (!env[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} is required when USE_FIREBASE_EMULATORS=true`,
          });
        }
      }
      return;
    }
    if (env.NODE_ENV === "production" && !env.RESEND_API_KEY && !env.STAGING) {
      ctx.addIssue({
        code: "custom",
        path: ["RESEND_API_KEY"],
        message:
          "RESEND_API_KEY is required in production when emulators are off (or set STAGING=true for a test deployment)",
      });
    }
    if (env.PAYMOB_SECRET_KEY) {
      for (const key of [
        "PAYMOB_PUBLIC_KEY",
        "PAYMOB_HMAC_SECRET",
        "PAYMOB_INTEGRATION_IDS",
      ] as const) {
        if (!env[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} is required when PAYMOB_SECRET_KEY is set`,
          });
        }
      }
    }
    if (env.NODE_ENV === "production" && !env.FIREBASE_SERVICE_ACCOUNT) {
      ctx.addIssue({
        code: "custom",
        path: ["FIREBASE_SERVICE_ACCOUNT"],
        message: "FIREBASE_SERVICE_ACCOUNT is required in production when emulators are off",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Parse an env source and throw a readable, aggregated error on failure. */
export function parseEnv<S extends z.ZodType>(
  schema: S,
  source: Record<string, string | undefined>,
  label: string,
): z.infer<S> {
  // A blank `KEY=` line means "not set", as people expect from env files.
  const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = schema.safeParse(present);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid ${label} environment variables:\n${details}`);
  }
  return result.data;
}
