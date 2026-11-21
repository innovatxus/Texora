import { isEarlyOfferOpen } from "@/lib/merchant/early-offer";
import { EarlyRegistrationPromo } from "./EarlyRegistrationPromo";

/** The early-registration promo, only while the offer is on and places remain. */
export async function EarlyRegistrationOffer() {
  const open = await isEarlyOfferOpen().catch(() => false);
  return open ? <EarlyRegistrationPromo /> : null;
}
