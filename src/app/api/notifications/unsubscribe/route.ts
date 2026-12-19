import { connection } from "next/server";
import { cancelAlerts } from "@/lib/notifications/process";
import { verifyToken } from "@/lib/orders/token";

/**
 * One-click unsubscribe (RFC 8058): mail apps POST here from the
 * List-Unsubscribe header of product alerts. The link is signed per address,
 * so nobody can stop someone else's alerts.
 */
export async function POST(request: Request) {
  await connection();
  const url = new URL(request.url);
  const email = url.searchParams.get("email") ?? "";
  const token = url.searchParams.get("t") ?? "";
  if (!email || !token || !verifyToken("unsubscribe", email, token)) {
    return new Response("This link isn't valid.", { status: 403 });
  }
  await cancelAlerts(email);
  return new Response("Unsubscribed.", { status: 200, headers: { "Cache-Control": "no-store" } });
}
