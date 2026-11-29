import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { z } from "zod";
import type { CheckoutAddress } from "@/lib/orders/checkout-schema";
import { persistStorage } from "@/lib/storage/local";

export type DeliveryChoice = { method: "standard" } | { method: "express" };
export type PaymentChoice = "card" | "cod";

/**
 * What checkout keeps in this tab: choices only. The email and addresses stay
 * in memory, never in storage page scripts can read, so a refresh asks for them again.
 */
const savedCheckoutSchema = z.object({
  delivery: z.object({ method: z.enum(["standard", "express"]) }).nullable(),
  billingSameAsShipping: z.boolean(),
  paymentMethod: z.enum(["card", "cod"]).nullable(),
  marketingOptIn: z.boolean(),
  idempotencyKey: z.string().min(1).max(100),
});
type SavedCheckout = z.infer<typeof savedCheckoutSchema>;
const SAVED_VERSION = 2;

interface CheckoutState {
  email: string | null;
  shippingAddress: CheckoutAddress | null;
  delivery: DeliveryChoice | null;
  billingSameAsShipping: boolean;
  billingAddress: CheckoutAddress | null;
  paymentMethod: PaymentChoice | null;
  marketingOptIn: boolean;
  /** One per checkout attempt; a retry of the same attempt can never double-order. */
  idempotencyKey: string;
  setContact: (email: string, marketingOptIn: boolean) => void;
  setShippingAddress: (address: CheckoutAddress) => void;
  setDelivery: (delivery: DeliveryChoice) => void;
  setPayment: (payment: {
    method: PaymentChoice;
    billingSameAsShipping: boolean;
    billingAddress: CheckoutAddress | null;
  }) => void;
  reset: () => void;
}

const newKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? `chk-${crypto.randomUUID()}`
    : `chk-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const initial = () => ({
  email: null,
  shippingAddress: null,
  delivery: null,
  billingSameAsShipping: true,
  billingAddress: null,
  paymentMethod: null,
  marketingOptIn: false,
  idempotencyKey: newKey(),
});

/** The part of checkout that is saved: never the email or addresses. */
function choicesOf(state: SavedCheckout): SavedCheckout {
  const { delivery, billingSameAsShipping, paymentMethod, marketingOptIn, idempotencyKey } = state;
  return { delivery, billingSameAsShipping, paymentMethod, marketingOptIn, idempotencyKey };
}

/** Checkout choices in sessionStorage: survive a refresh, cleared when the tab closes. */
export const useCheckoutStore = create<CheckoutState>()(
  persist<CheckoutState, [], [], SavedCheckout>(
    (set) => ({
      ...initial(),
      setContact: (email, marketingOptIn) => set({ email, marketingOptIn }),
      setShippingAddress: (shippingAddress) => set({ shippingAddress }),
      setDelivery: (delivery) => set({ delivery }),
      setPayment: ({ method, billingSameAsShipping, billingAddress }) =>
        set({ paymentMethod: method, billingSameAsShipping, billingAddress }),
      reset: () => set(initial()),
    }),
    {
      name: "tx_checkout",
      version: SAVED_VERSION,
      storage: persistStorage("checkout", savedCheckoutSchema, SAVED_VERSION),
      partialize: choicesOf,
      // Version 1 also held the email and addresses; parsing drops them and keeps the choices.
      migrate: (persisted) => {
        const parsed = savedCheckoutSchema.safeParse(persisted);
        return parsed.success ? parsed.data : choicesOf(initial());
      },
      skipHydration: true,
    },
  ),
);

const subscribe = (onChange: () => void) => useCheckoutStore.persist.onFinishHydration(onChange);

/** True once the checkout store has loaded from sessionStorage. */
export function useCheckoutHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => useCheckoutStore.persist.hasHydrated(),
    () => false,
  );
}

export type CheckoutStep = "contact" | "shipping" | "delivery" | "payment" | "review";

/** The first step still missing information (guards deep links and refreshes). */
export function firstIncompleteStep(
  state: Pick<CheckoutState, "email" | "shippingAddress" | "delivery" | "paymentMethod">,
): CheckoutStep {
  if (!state.email) return "contact";
  if (!state.shippingAddress) return "shipping";
  if (!state.delivery) return "delivery";
  if (!state.paymentMethod) return "payment";
  return "review";
}
