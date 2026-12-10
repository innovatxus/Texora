import type { Order } from "@/lib/validation/commerce";
import {
  canMoveTo,
  everythingDelivered,
  merchantOrderView,
  nextStage,
  statusAfterShipment,
} from "./orders";

const line = (sku: string, vendorId?: string, quantity = 1) =>
  ({
    sku,
    productId: `p-${sku}`,
    name: sku,
    colorName: "Navy",
    size: "M",
    fitFamily: "regular",
    imageUrl: "",
    unitPrice: 5000,
    quantity,
    discount: 0,
    lineTotal: 5000 * quantity,
    finalSale: false,
    ...(vendorId ? { vendorId, shopId: `s-${vendorId}`, shopName: `Shop ${vendorId}` } : {}),
  }) as Order["lines"][number];

const order = (over: Partial<Order> = {}): Order =>
  ({
    id: "o1",
    number: "TX-100900",
    status: "placed",
    vendorIds: ["v1", "v2"],
    placedAt: new Date("2026-10-21T10:00:00Z"),
    lines: [line("TX-OWN"), line("V1-A", "v1", 2), line("V1-B", "v1"), line("V2-A", "v2")],
    shipments: [],
    shippingAddress: {
      firstName: "Ada",
      lastName: "L",
      line1: "1 St",
      city: "Zamalek",
      region: "C",
      postalCode: "11211",
      country: "EG",
    },
    delivery: { method: "standard" },
    payments: [{ provider: "paymob", ref: "1001", amount: 1, status: "captured" }],
    ...over,
  }) as unknown as Order;

describe("merchantOrderView", () => {
  it("shows only the merchant's lines and totals, never payments", () => {
    const view = merchantOrderView(order(), "v1");
    expect(view?.lines.map((l) => l.sku)).toEqual(["V1-A", "V1-B"]);
    expect(view).toMatchObject({
      items: 3,
      total: 15000,
      stage: "new",
      unshipped: ["V1-A", "V1-B"],
    });
    expect(view && "payments" in view).toBe(false);
  });

  it("returns nothing for a merchant without lines", () => {
    expect(merchantOrderView(order(), "v3")).toBeNull();
  });

  it("follows the merchant's own parcels", () => {
    const shipped = order({
      status: "partially_shipped",
      shipments: [
        {
          id: "s1",
          carrier: "UPS",
          trackingNumber: "1Z",
          skus: ["V1-A", "V1-B"],
          status: "in_transit",
        },
        { id: "s2", carrier: "USPS", trackingNumber: "94", skus: ["V2-A"], status: "delivered" },
      ],
    });
    expect(merchantOrderView(shipped, "v1")).toMatchObject({ stage: "shipped", unshipped: [] });
    expect(merchantOrderView(shipped, "v1")?.shipments.map((s) => s.id)).toEqual(["s1"]);
    expect(merchantOrderView(shipped, "v2")?.stage).toBe("delivered");
    const partly = order({
      shipments: [
        { id: "s1", carrier: "UPS", trackingNumber: "1Z", skus: ["V1-A"], status: "in_transit" },
      ],
    });
    expect(merchantOrderView(partly, "v1")).toMatchObject({
      stage: "new",
      partlyShipped: true,
      unshipped: ["V1-B"],
    });
    expect(merchantOrderView(order({ status: "cancelled" }), "v1")?.stage).toBe("cancelled");
  });
});

describe("statusAfterShipment", () => {
  it("is shipped only when every seller's lines are in a parcel", () => {
    expect(statusAfterShipment(order(), ["V1-A", "V1-B"])).toBe("partially_shipped");
    expect(
      statusAfterShipment(order({ shipments: [{ skus: ["TX-OWN", "V2-A"] } as never] }), [
        "V1-A",
        "V1-B",
      ]),
    ).toBe("shipped");
  });
});

describe("the merchant's steps", () => {
  const at = new Date("2026-12-10T10:00:00Z");
  const withStage = (stage: "received" | "preparing" | "ready") =>
    order({
      fulfilment: {
        v1: { stage, history: [{ stage, at }], updatedAt: at },
      },
    });

  it("shows each merchant's own step, never another's", () => {
    expect(merchantOrderView(withStage("preparing"), "v1")?.stage).toBe("preparing");
    expect(merchantOrderView(withStage("preparing"), "v2")?.stage).toBe("new");
  });

  it("moves forward only, may skip ahead, and delivers only once shipped", () => {
    expect(canMoveTo("new", "received")).toBe(true);
    expect(canMoveTo("new", "shipped")).toBe(true);
    expect(canMoveTo("preparing", "received")).toBe(false);
    expect(canMoveTo("ready", "delivered")).toBe(false);
    expect(canMoveTo("shipped", "delivered")).toBe(true);
    expect(canMoveTo("delivered", "shipped")).toBe(false);
    expect(canMoveTo("cancelled", "received")).toBe(false);
    expect([nextStage("new"), nextStage("ready"), nextStage("delivered")]).toEqual([
      "received",
      "shipped",
      null,
    ]);
  });

  it("is delivered once every line from every seller has arrived", () => {
    const parcels = (status: "in_transit" | "delivered") =>
      [
        {
          id: "a",
          carrier: "UPS",
          trackingNumber: "1",
          skus: ["TX-OWN", "V1-A", "V1-B"],
          status: "delivered",
        },
        { id: "b", carrier: "UPS", trackingNumber: "2", skus: ["V2-A"], status },
      ] as Order["shipments"];
    expect(everythingDelivered(order({ shipments: parcels("in_transit") }))).toBe(false);
    expect(everythingDelivered(order({ shipments: parcels("delivered") }))).toBe(true);
    expect(everythingDelivered(order({ shipments: parcels("delivered").slice(0, 1) }))).toBe(false);
  });
});
