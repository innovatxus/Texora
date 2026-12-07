import { STATUS_LABELS } from "@/lib/orders/tracking";
import { RETURN_STATUS_LABELS } from "@/lib/returns/policy";
import type { OrderStatus, Return } from "@/lib/validation";
import { StatusPill } from "./ui";
import { getT } from "@/i18n/server";
import { Tx } from "@/i18n/client";

const ORDER_TONES: Record<OrderStatus, "neutral" | "success" | "warning" | "danger"> = {
  pending_payment: "warning",
  placed: "neutral",
  processing: "neutral",
  partially_shipped: "warning",
  shipped: "success",
  delivered: "success",
  cancelled: "danger",
  partially_refunded: "warning",
  refunded: "danger",
};

/** Order status as a coloured pill. */
export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return (
    <StatusPill tone={ORDER_TONES[status]}>
      <Tx>{STATUS_LABELS[status]}</Tx>
    </StatusPill>
  );
}

const RETURN_TONES: Record<Return["status"], "neutral" | "success" | "warning" | "danger"> = {
  requested: "warning",
  approved: "neutral",
  denied: "danger",
  in_transit: "neutral",
  received: "warning",
  inspected: "warning",
  refunded: "success",
  closed: "neutral",
};

/** Return status as a coloured pill (staff wording). */
export async function ReturnStatusPill({ status }: { status: Return["status"] }) {
  const t = await getT();
  return (
    <StatusPill tone={RETURN_TONES[status]}>
      {status === "approved" ? t("Approved") : t(RETURN_STATUS_LABELS[status])}
    </StatusPill>
  );
}

export { formatDate, formatDateTime } from "@/lib/format/date";
