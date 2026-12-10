"use client";

import { useState, type FormEvent } from "react";
import { FormMessage } from "@/components/merchant/forms/ErrorSummary";
import { Button, Input, Select } from "@/components/primitives";
import { CARRIERS } from "@/config/merchant";
import { updateFulfilmentAction } from "@/lib/merchant/actions/orders";
import { MERCHANT_STAGE_LABELS, nextStage, type MerchantStage } from "@/lib/merchant/orders";
import type { FulfilmentStage } from "@/lib/validation/commerce";
import { useRouter, useT } from "@/i18n/client";
import { cn } from "@/lib/utils/cn";

const STEPS: readonly FulfilmentStage[] = [
  "received",
  "preparing",
  "ready",
  "shipped",
  "delivered",
];

/** The button for each step before shipping. */
const STEP_ACTION: Partial<Record<FulfilmentStage, string>> = {
  received: "Confirm you received it",
  preparing: "Start preparing",
  ready: "Mark ready to ship",
};

/** "2026-12-14" from a date (Cairo calendar day). */
const isoDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(d);

/**
 * The merchant moves their part of an order along: received, preparing,
 * ready to ship, shipped (carrier, tracking, expected delivery) and
 * delivered. Each update reaches the Texora team and the customer.
 */
export function OrderProgress({
  orderId,
  stage,
  expectedTo,
  estimatedTo,
}: {
  orderId: string;
  stage: MerchantStage;
  expectedTo?: Date;
  /** The delivery date promised at checkout, as the default. */
  estimatedTo: Date;
}) {
  const t = useT();
  const router = useRouter();
  const [carrier, setCarrier] = useState<string>(CARRIERS[0]);
  const [tracking, setTracking] = useState("");
  const [expected, setExpected] = useState(isoDay(expectedTo ?? estimatedTo));
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  const send = async (key: string, input: Record<string, unknown>, done: string) => {
    setPending(key);
    setErrors({});
    setMessage(null);
    const result = await updateFulfilmentAction({ orderId, ...input });
    setPending(null);
    if (result.ok) {
      setMessage({ tone: "success", text: done });
      router.refresh();
      return;
    }
    const fields = result.error.fieldErrors ?? {};
    setErrors({ trackingNumber: fields.trackingNumber?.[0], expectedTo: fields.expectedTo?.[0] });
    if (!fields.trackingNumber && !fields.expectedTo)
      setMessage({ tone: "error", text: result.error.message });
  };

  const next = nextStage(stage);
  const current = stage === "new" || stage === "cancelled" ? -1 : STEPS.indexOf(stage);
  const beforeShipping = current < STEPS.indexOf("shipped");

  const ship = (event: FormEvent) => {
    event.preventDefault();
    void send(
      "ship",
      { stage: "shipped", carrier, trackingNumber: tracking, expectedTo: expected },
      t("Marked as shipped. We emailed the customer the tracking details."),
    );
  };
  const reschedule = (event: FormEvent) => {
    event.preventDefault();
    void send(
      "expected",
      { expectedTo: expected },
      t("Delivery date updated. We let the customer know."),
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex flex-col gap-2 text-sm">
        {STEPS.map((step, i) => (
          <li
            key={step}
            aria-current={i === current ? "step" : undefined}
            className="flex items-center gap-3"
          >
            <span
              aria-hidden
              className={cn(
                "size-3 shrink-0 rounded-full border",
                i <= current ? "border-ink bg-ink" : "border-line-strong",
              )}
            />
            <span className={cn(i === current && "font-medium", i > current && "text-ink-soft")}>
              {t(MERCHANT_STAGE_LABELS[step])}
            </span>
            {i <= current && <span className="sr-only">{t(" (done)")}</span>}
          </li>
        ))}
      </ol>

      {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}

      {next && STEP_ACTION[next] && (
        <Button
          variant="secondary"
          className="self-start"
          loading={pending === next}
          onClick={() =>
            void send(
              next,
              { stage: next },
              t("Updated to “{stage}”. The customer and the Texora team can see it.", {
                stage: t(MERCHANT_STAGE_LABELS[next]),
              }),
            )
          }
        >
          {t(STEP_ACTION[next] ?? "")}
        </Button>
      )}

      {beforeShipping && (
        <form
          onSubmit={ship}
          noValidate
          aria-label={t("Mark shipped")}
          className="flex flex-col gap-4 border-t border-line pt-4"
        >
          <h3 className="text-label">{t("Ship your items")}</h3>
          <Select
            id="ship-carrier"
            label={t("Carrier")}
            options={CARRIERS.map((c) => ({ value: c, label: c }))}
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
          />
          <Input
            id="ship-tracking"
            label={t("Tracking number")}
            required
            autoComplete="off"
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
            error={errors.trackingNumber}
          />
          <Input
            id="ship-expected"
            type="date"
            label={t("Expected delivery")}
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            error={errors.expectedTo}
          />
          <Button type="submit" loading={pending === "ship"} className="self-start">
            {t("Mark shipped")}
          </Button>
        </form>
      )}

      {stage === "shipped" && (
        <Button
          className="self-start"
          loading={pending === "delivered"}
          onClick={() =>
            void send(
              "delivered",
              { stage: "delivered" },
              t("Marked as delivered. We let the customer know."),
            )
          }
        >
          {t("Mark delivered")}
        </Button>
      )}

      {stage === "shipped" && (
        <form
          onSubmit={reschedule}
          noValidate
          aria-label={t("Change the expected delivery")}
          className="flex flex-col gap-3 border-t border-line pt-4"
        >
          <Input
            id="expected-delivery"
            type="date"
            label={t("Expected delivery")}
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            error={errors.expectedTo}
          />
          <Button
            type="submit"
            variant="secondary"
            loading={pending === "expected"}
            className="self-start"
          >
            {t("Update delivery date")}
          </Button>
        </form>
      )}
    </div>
  );
}
