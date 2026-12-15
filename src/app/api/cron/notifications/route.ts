import { retryFailedEmails } from "@/lib/email/send";
import { deliverScheduledGiftCards } from "@/lib/giftcards/service";
import { processAlerts } from "@/lib/notifications/process";
import { isAuthorisedCron } from "@/lib/security/cron";

/**
 * Scheduled: sends back-in-stock and price-drop alerts whose condition is
 * met, e-gift cards whose delivery date has arrived, and emails our provider
 * refused earlier.
 */
export async function POST(request: Request) {
  if (!isAuthorisedCron(request.headers.get("authorization")))
    return new Response("Unauthorized", { status: 401 });
  const [alerts, giftCards, emails] = await Promise.all([
    processAlerts(),
    deliverScheduledGiftCards(),
    retryFailedEmails(),
  ]);
  return Response.json({ alerts, giftCardsDelivered: giftCards, emails });
}

/** Vercel Cron calls with GET and `Authorization: Bearer $CRON_SECRET`; same handler and check. */
export const GET = POST;
