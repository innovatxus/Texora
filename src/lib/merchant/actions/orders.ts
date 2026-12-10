"use server";

import { z } from "zod";
import { CARRIERS } from "@/config/merchant";
import { ActionError, runAction } from "@/lib/actions/run-action";
import { FULFILMENT_STAGES } from "@/lib/validation/commerce";
import { updateFulfilment } from "../order-service";

const DAY_MS = 86_400_000;

/** A calendar day ("2026-12-14") as midday UTC, so it reads as that day in Cairo. */
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the expected delivery date")
  .transform((value) => new Date(`${value}T12:00:00Z`))
  .refine((d) => !Number.isNaN(d.getTime()), "Choose the expected delivery date")
  .refine((d) => d.getTime() >= Date.now() - DAY_MS, "The expected delivery can't be in the past")
  .refine((d) => d.getTime() <= Date.now() + 90 * DAY_MS, "Choose a date within the next 90 days");

/**
 * A merchant's update on their part of an order: the next step (received,
 * preparing, ready to ship, shipped with carrier and tracking, delivered)
 * and/or the expected delivery date.
 */
export async function updateFulfilmentAction(input: unknown) {
  return runAction(input, {
    schema: z
      .object({
        orderId: z.string().min(1).max(128),
        stage: z.enum(FULFILMENT_STAGES).optional(),
        carrier: z.enum(CARRIERS).optional(),
        trackingNumber: z.string().trim().max(40).optional(),
        expectedTo: z.union([day, z.literal("").transform(() => undefined)]).optional(),
      })
      .superRefine((v, ctx) => {
        if (v.stage === "shipped" && (v.trackingNumber ?? "").length < 4)
          ctx.addIssue({
            code: "custom",
            path: ["trackingNumber"],
            message: "Enter the tracking number",
          });
        if (!v.stage && !v.expectedTo)
          ctx.addIssue({
            code: "custom",
            path: ["expectedTo"],
            message: "Choose the expected delivery date",
          });
      }),
    access: { permission: "vendor.orders.read" },
    handler: async ({ orderId, stage, carrier, trackingNumber, expectedTo }, { session }) => {
      if (!session?.vendorId)
        throw new ActionError("forbidden", "You don't have a merchant account");
      const view = await updateFulfilment({ session, vendorId: session.vendorId }, orderId, {
        ...(stage ? { stage } : {}),
        ...(carrier ? { carrier } : {}),
        ...(trackingNumber ? { trackingNumber } : {}),
        ...(expectedTo ? { expectedTo } : {}),
      });
      return { stage: view.stage };
    },
  });
}
