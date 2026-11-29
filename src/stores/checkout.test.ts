import { firstIncompleteStep, useCheckoutStore } from "./checkout";

const address = {
  firstName: "A",
  lastName: "B",
  line1: "1 Main",
  city: "Zamalek",
  region: "C",
  postalCode: "11211",
  country: "EG" as const,
  phone: "01012345678",
};

describe("firstIncompleteStep", () => {
  it("walks the steps in order", () => {
    expect(
      firstIncompleteStep({
        email: null,
        shippingAddress: null,
        delivery: null,
        paymentMethod: null,
      }),
    ).toBe("contact");
    expect(
      firstIncompleteStep({
        email: "a@b.co",
        shippingAddress: null,
        delivery: null,
        paymentMethod: null,
      }),
    ).toBe("shipping");
    expect(
      firstIncompleteStep({
        email: "a@b.co",
        shippingAddress: address,
        delivery: null,
        paymentMethod: null,
      }),
    ).toBe("delivery");
    expect(
      firstIncompleteStep({
        email: "a@b.co",
        shippingAddress: address,
        delivery: { method: "standard" },
        paymentMethod: null,
      }),
    ).toBe("payment");
    expect(
      firstIncompleteStep({
        email: "a@b.co",
        shippingAddress: address,
        delivery: { method: "standard" },
        paymentMethod: "cod",
      }),
    ).toBe("review");
  });
});

describe("saved checkout", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    useCheckoutStore.getState().reset();
  });

  it("keeps the choices in this tab, never the email or addresses", async () => {
    useCheckoutStore.getState().setContact("ada@example.com", true);
    useCheckoutStore.getState().setShippingAddress(address);
    useCheckoutStore.getState().setDelivery({ method: "express" });
    const saved = window.sessionStorage.getItem("tx_checkout") ?? "";
    expect(saved).toContain('"method":"express"');
    expect(saved).not.toContain("ada@example.com");
    expect(saved).not.toContain("Zamalek");
  });

  it("drops the email and addresses kept by the previous version", async () => {
    window.sessionStorage.setItem(
      "tx_checkout",
      JSON.stringify({
        v: 1,
        at: Date.now(),
        d: {
          email: "ada@example.com",
          shippingAddress: address,
          delivery: { method: "standard" },
          billingSameAsShipping: false,
          billingAddress: address,
          paymentMethod: "cod",
          marketingOptIn: false,
          idempotencyKey: "chk-old-attempt",
        },
      }),
    );
    await useCheckoutStore.persist.rehydrate();
    const state = useCheckoutStore.getState();
    expect(state).toMatchObject({
      email: null,
      shippingAddress: null,
      billingAddress: null,
      delivery: { method: "standard" },
      paymentMethod: "cod",
      idempotencyKey: "chk-old-attempt",
    });
    expect(window.sessionStorage.getItem("tx_checkout")).not.toContain("ada@example.com");
  });
});
