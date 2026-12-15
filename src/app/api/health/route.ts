import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";

/**
 * Health check. Anyone gets `{ ok }`. With `Authorization: Bearer $CRON_SECRET`
 * it also reports each start-up step (environment, Firebase Admin, a Firestore
 * read) with the error message when one fails. It never returns values,
 * only names and messages. Each step is loaded lazily so a failure in one is
 * reported instead of crashing the route.
 */
export async function GET(request: Request) {
  await connection();
  const steps: Record<string, string> = {};
  const run = async (name: string, step: () => Promise<unknown>) => {
    try {
      await step();
      steps[name] = "ok";
      return true;
    } catch (error) {
      steps[name] = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      return false;
    }
  };

  const envOk = await run("env", () => import("@/lib/env/server"));
  const adminOk =
    envOk &&
    (await run("firebaseAdmin", async () => {
      const { getFirebaseAdmin } = await import("@/lib/firebase/admin");
      getFirebaseAdmin();
    }));
  if (adminOk) {
    await run("firestoreRead", async () => {
      const { getFirebaseAdmin } = await import("@/lib/firebase/admin");
      await getFirebaseAdmin().db.collection("settings").doc("store").get();
    });
  }
  // The sending domain loses its "verified" status when its DNS records go
  // missing, and then every email is refused: worth failing the check for.
  if (envOk && process.env.RESEND_API_KEY) {
    await run("emailDomain", async () => {
      const response = await fetch("https://api.resend.com/domains", {
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      const body = (await response.json()) as { data?: Array<{ name: string; status: string }> };
      const sender = (process.env.EMAIL_FROM ?? "").match(/@([^>\s]+)/)?.[1] ?? "";
      const domain = body.data?.find((d) => d.name === sender);
      if (!domain) throw new Error(`Sending domain ${sender || "(none)"} isn't set up in Resend`);
      if (domain.status !== "verified")
        throw new Error(`Sending domain ${domain.name} is ${domain.status} in Resend`);
    });
  }
  const ok = Object.values(steps).every((s) => s === "ok");

  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const detailed =
    Boolean(secret) &&
    expected.length === Buffer.byteLength(header) &&
    timingSafeEqual(expected, Buffer.from(header));

  return Response.json(
    detailed
      ? {
          ok,
          steps,
          runtime: process.version,
          region: process.env.VERCEL_REGION ?? null,
          present: Object.fromEntries(
            [
              "FIREBASE_SERVICE_ACCOUNT",
              "FIREBASE_PROJECT_ID",
              "FIREBASE_STORAGE_BUCKET",
              "ORDER_TOKEN_SECRET",
              "STAGING",
              "NEXT_PUBLIC_SITE_URL",
              // What merchants and shoppers depend on beyond the database:
              "RESEND_API_KEY",
              "EMAIL_FROM",
              "CHATGPT_API_KEY",
              "CRON_SECRET",
              "PAYMOB_SECRET_KEY",
              "PAYMOB_HMAC_SECRET",
              "PAYMOB_INTEGRATION_IDS",
            ].map((key) => [key, Boolean(process.env[key])]),
          ),
        }
      : { ok },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
