import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }),
  headers: async () => new Headers(),
}));

const { getFirebaseAdmin } = await import("@/lib/firebase/admin");
const { getOrder } = await import("@/lib/data/orders");
const orderService = await import("@/lib/admin/order-service");
const returnService = await import("@/lib/admin/return-service");
const catalog = await import("@/lib/admin/catalog-service");
const { adjustStock } = await import("@/lib/admin/inventory-service");
const merch = await import("@/lib/admin/merch-service");
const people = await import("@/lib/admin/people-service");
const site = await import("@/lib/admin/site-service");
const { requestReturn } = await import("@/lib/returns/request-return");
const { generateSeed } = await import("../fixtures/seed/generate");
import type { Session } from "@/lib/auth/session";
import type { Role } from "@/lib/auth/rbac";

const seed = generateSeed();
const { db } = getFirebaseAdmin();
const as = (role: Role): Session => ({
  uid: `seed-${role}`,
  email: `${role.replace(/_/g, "-")}@texora.test`,
  role,
  vendorId: null,
});
const admin = as("admin");
const agent = as("customer_service");

let n = 0;
/** A fresh copy of a seeded order, so tests never share state. */
async function cloneOrder(from: string, overrides: Record<string, unknown> = {}): Promise<string> {
  const template = seed.orders.find((o) => o.id === from);
  if (!template) throw new Error(`No seed order ${from}`);
  const { id: _id, ...fields } = template;
  n += 1;
  const id = `it-bo-${from}-${n}`;
  await db
    .collection("orders")
    .doc(id)
    .set({ ...fields, number: `TX-9${String(n).padStart(5, "0")}`, ...overrides });
  return id;
}
const stock = async (sku: string, location = "online") =>
  Number((await db.collection("variants").doc(sku).get()).get(`stockByLocation.${location}`) ?? 0);

describe("refunds", () => {
  it("holds customer service to the per-order limit and admins past it", async () => {
    // An order above the EGP 10,000 customer service limit (cash on delivery, paid).
    const template = seed.orders.find((o) => o.id === "seed-order-delivered");
    if (!template) throw new Error("No seed order");
    const total = 2_000_000;
    const id = await cloneOrder("seed-order-delivered", {
      totals: { ...template.totals, total },
      payments: [{ provider: "cod", ref: "it-cod", amount: total, status: "captured" }],
    });

    await expect(orderService.refundOrder(agent, id, 1_500_000, "Too much")).rejects.toMatchObject({
      code: "limit_exceeded",
    });
    const first = await orderService.refundOrder(agent, id, 10_000, "Goodwill");
    // Pay on delivery: the money goes back by hand, and the refund says so.
    expect(first.manual).toBe(10_000);
    expect((await getOrder(id))?.status).toBe("partially_refunded");

    await orderService.refundOrder(admin, id, total - 10_000, "Rest");
    const done = await getOrder(id);
    expect(done?.status).toBe("refunded");
    await expect(orderService.refundOrder(admin, id, 1, "Again")).rejects.toMatchObject({
      code: "conflict",
    });
    const audit = await db
      .collection("auditLogs")
      .where("target.id", "==", id)
      .where("action", "==", "orders.refund")
      .get();
    expect(audit.size).toBe(2);
  });
});

describe("delivery address changes", () => {
  const address = {
    firstName: "Ada",
    lastName: "Lovelace",
    line1: "3 Taha Hussein Street",
    city: "Zamalek",
    region: "C",
    postalCode: "11211",
    country: "EG" as const,
    phone: "+201012345678",
  };

  it("corrects the address within the delivery zone, with a note and an audit entry", async () => {
    const id = await cloneOrder("seed-order-placed");
    await orderService.updateShippingAddress(agent, id, { ...address, region: "GZ" });
    const order = await getOrder(id);
    expect(order?.shippingAddress).toMatchObject({ line1: "3 Taha Hussein Street", region: "GZ" });
    expect(order?.notes.some((n) => n.text === "Delivery address changed")).toBe(true);
    const audit = await db
      .collection("auditLogs")
      .where("target.id", "==", id)
      .where("action", "==", "orders.update_address")
      .get();
    expect(audit.size).toBe(1);
  });

  it("refuses another delivery zone and shipped orders", async () => {
    const id = await cloneOrder("seed-order-placed");
    await expect(
      orderService.updateShippingAddress(agent, id, { ...address, region: "ASN" }),
    ).rejects.toMatchObject({ code: "conflict", field: "region" });
    const shipped = await cloneOrder("seed-order-shipped");
    await expect(orderService.updateShippingAddress(agent, shipped, address)).rejects.toMatchObject(
      { code: "conflict" },
    );
  });
});

describe("cancellation and fulfilment", () => {
  it("cancels an unshipped order and puts the stock back", async () => {
    const id = await cloneOrder("seed-order-placed");
    const order = await getOrder(id);
    const line = order?.lines[0];
    if (!line) throw new Error("no line");
    const before = await stock(line.sku);
    await orderService.cancelOrder(admin, id, "Customer asked");
    expect((await getOrder(id))?.status).toBe("cancelled");
    expect(await stock(line.sku)).toBe(before + line.quantity);
    await expect(orderService.cancelOrder(admin, id, "Twice")).rejects.toMatchObject({
      code: "conflict",
    });
  });

  it("ships in parcels, then delivers and captures pay-on-delivery", async () => {
    const id = await cloneOrder("seed-order-placed");
    const order = await getOrder(id);
    const [a, b] = order?.lines ?? [];
    if (!a || !b) throw new Error("expected two lines");
    await orderService.markProcessing(admin, id);
    await orderService.addShipment(admin, id, {
      carrier: "UPS",
      trackingNumber: "1Z1",
      skus: [a.sku],
    });
    expect((await getOrder(id))?.status).toBe("partially_shipped");
    await orderService.addShipment(admin, id, {
      carrier: "UPS",
      trackingNumber: "1Z2",
      skus: [b.sku],
    });
    expect((await getOrder(id))?.status).toBe("shipped");
    await orderService.markDelivered(admin, id);
    const delivered = await getOrder(id);
    expect(delivered?.status).toBe("delivered");
    expect(delivered?.shipments.every((s) => s.status === "delivered")).toBe(true);
    expect(delivered?.payments.find((p) => p.provider === "cod")?.status).toBe("captured");
  });

  it("refuses to ship items that aren't in the order", async () => {
    const id = await cloneOrder("seed-order-placed");
    await expect(
      orderService.addShipment(admin, id, { carrier: "UPS", trackingNumber: "1Z", skus: ["NOPE"] }),
    ).rejects.toMatchObject({ code: "conflict" });
  });
});

describe("returns in the back office", () => {
  it("restocks only resellable items and refunds the estimate", async () => {
    const id = await cloneOrder("seed-order-delivered");
    const order = await getOrder(id);
    const [a, b] = (order?.lines ?? []).filter((l) => !l.finalSale);
    if (!order || !a || !b) throw new Error("expected two returnable lines");
    const created = await requestReturn(order, {
      lines: [
        { sku: a.sku, quantity: 1, reason: "too_small" },
        { sku: b.sku, quantity: 1, reason: "damaged" },
      ],
      method: "mail",
      refundTo: "original",
    });
    const [beforeA, beforeB] = [await stock(a.sku), await stock(b.sku)];
    await returnService.receiveReturn(admin, created.returnId, {
      conditions: { [a.sku]: "resellable", [b.sku]: "damaged" },
      location: "online",
    });
    expect(await stock(a.sku)).toBe(beforeA + 1);
    expect(await stock(b.sku)).toBe(beforeB);

    const refunded = await returnService.refundReturn(admin, created.returnId);
    const record = (await db.collection("returns").doc(created.returnId).get()).data();
    expect(record).toMatchObject({ status: "refunded", refundAmount: refunded.amount });
    expect((await getOrder(id))?.refunds.some((r) => r.id === `return-${created.returnId}`)).toBe(
      true,
    );
  });

  it("issues store credit as an emailed gift card", async () => {
    const id = await cloneOrder("seed-order-delivered");
    const order = await getOrder(id);
    const line = order?.lines.find((l) => !l.finalSale);
    if (!order || !line) throw new Error("no line");
    const created = await requestReturn(order, {
      lines: [{ sku: line.sku, quantity: 1, reason: "changed_mind" }],
      method: "store",
      storeId: "zamalek",
      refundTo: "store_credit",
    });
    await returnService.receiveReturn(admin, created.returnId, {
      conditions: {},
      location: "zamalek",
    });
    const result = await returnService.refundReturn(admin, created.returnId);
    expect(result.storeCreditLast4).toMatch(/^[A-Z0-9]{4}$/);
    const refund = (await getOrder(id))?.refunds.find((r) => r.id === `return-${created.returnId}`);
    expect(refund?.storeCredit).toBe(true);
    const mail = await db.collection("emailOutbox").where("kind", "==", "store_credit").get();
    expect(mail.size).toBeGreaterThan(0);
  });
});

describe("catalog and pricing", () => {
  // The last full-price SKU: other suites pick from the start of the list.
  const variant = [...seed.variants].reverse().find((v) => v.compareAtPrice === undefined);
  if (!variant) throw new Error("no full-price variant");

  it("markdowns update the product's price range and sale badge", async () => {
    await catalog.setVariantPrice(
      as("pricing_manager"),
      variant.sku,
      5_000,
      9_000,
      "Test markdown",
    );
    let product = (await db.collection("products").doc(variant.productId).get()).data();
    expect(product?.priceRange.compareAtMax).toBe(9_000);
    expect(product?.badges).toContain("sale");

    await catalog.setVariantPrice(
      as("pricing_manager"),
      variant.sku,
      variant.price,
      null,
      "Back to full",
    );
    product = (await db.collection("products").doc(variant.productId).get()).data();
    const others = seed.variants.filter(
      (v) => v.productId === variant.productId && v.compareAtPrice !== undefined,
    );
    if (others.length === 0) expect(product?.badges).not.toContain("sale");
  });

  it("price requests need someone else to approve them", async () => {
    const merchandiser = as("merchandiser");
    const requestId = await catalog.requestPriceChange(merchandiser, {
      sku: variant.sku,
      price: variant.price + 500,
      compareAtPrice: null,
      reason: "Cost increase",
    });
    await expect(
      catalog.decidePriceChange(merchandiser, requestId, "approved"),
    ).rejects.toMatchObject({
      code: "forbidden",
    });
    await catalog.decidePriceChange(as("pricing_manager"), requestId, "approved");
    expect(Number((await db.collection("variants").doc(variant.sku).get()).get("price"))).toBe(
      variant.price + 500,
    );
    // Leave the catalog as other suites expect it.
    await catalog.setVariantPrice(as("pricing_manager"), variant.sku, variant.price, null, "Reset");
  });

  it("imports CSV row by row", async () => {
    const product = seed.products.find((p) => p.status === "live");
    if (!product) throw new Error("no product");
    const result = await catalog.importProductsCsv(
      as("merchandiser"),
      `id,name,status\n${product.id},Renamed by CSV,\nnope,Missing,\n${product.id},,archived\n`,
      { canPublish: false },
    );
    expect(result.updated).toBe(1);
    expect(result.errors.map((e) => e.row)).toEqual([3, 4]);
    expect((await db.collection("products").doc(product.id).get()).get("name")).toBe(
      "Renamed by CSV",
    );
  });
});

describe("inventory", () => {
  it("adjusts stock with a reason and never goes below zero", async () => {
    const v = seed.variants[0];
    if (!v) throw new Error("no variant");
    const before = await stock(v.sku);
    await expect(
      adjustStock(admin, {
        sku: v.sku,
        location: "online",
        delta: -(before + 1),
        reason: "damaged",
      }),
    ).rejects.toMatchObject({ code: "conflict" });
    const result = await adjustStock(admin, {
      sku: v.sku,
      location: "online",
      delta: 5,
      reason: "received",
    });
    expect(result).toEqual({ before, after: before + 5 });
    const history = await db.collection("inventoryAdjustments").where("sku", "==", v.sku).get();
    expect(history.docs.some((d) => d.get("reason") === "received")).toBe(true);
  });
});

describe("reviews, loyalty and promotions", () => {
  it("approving a review updates the product's rating count", async () => {
    const product = seed.products.find((p) => p.status === "live");
    if (!product) throw new Error("no product");
    // Its own review, so the seeded moderation queue stays as other suites expect.
    const ref = await db.collection("reviews").add({
      productId: product.id,
      userId: "seed-customer",
      displayName: "Test R.",
      rating: 5,
      title: "Lovely",
      body: "Fits well and the fabric is great after washing.",
      photos: [],
      verifiedPurchase: false,
      helpfulCount: 0,
      status: "pending",
      createdAt: new Date(),
    });
    const count = (await db.collection("products").doc(product.id).get()).get("ratingCount");
    await merch.moderateReview(as("merchandiser"), ref.id, "approved");
    expect((await db.collection("products").doc(product.id).get()).get("ratingCount")).toBe(
      count + 1,
    );
    // Leave the product as other suites expect it.
    await ref.delete();
    await db
      .collection("products")
      .doc(product.id)
      .update({ ratingAvg: product.ratingAvg, ratingCount: product.ratingCount });
  });

  it("adjusts member points and refuses non-members", async () => {
    const balance = await people.adjustLoyalty(agent, "seed-loyalty_member", 250, "Goodwill");
    expect(balance).toBeGreaterThanOrEqual(250);
    await expect(people.adjustLoyalty(agent, "seed-customer", 100, "x")).rejects.toMatchObject({
      code: "conflict",
    });
    await expect(
      people.adjustLoyalty(agent, "seed-loyalty_member", -10_000_000, "Too many"),
    ).rejects.toMatchObject({ code: "conflict" });
  });

  it("creates a promotion and generates unique codes", async () => {
    const id = await merch.savePromotion(as("pricing_manager"), {
      name: "IT Flash Sale",
      type: "percent",
      value: 20,
      conditions: {},
      automatic: false,
      stackable: false,
      priority: 5,
      audience: "everyone",
      schedule: {},
      active: true,
    });
    const codes = await merch.generatePromoCodes(as("pricing_manager"), id, {
      prefix: "ITFLASH",
      count: 25,
    });
    expect(new Set(codes).size).toBe(25);
    expect((await merch.listPromoCodes(id)).length).toBe(25);
  });
});

describe("users, settings and content", () => {
  it("invites staff with a role, and protects self-changes", async () => {
    const { uid } = await people.inviteStaff(admin, {
      email: "new.agent@texora.test",
      firstName: "New",
      lastName: "Agent",
      role: "customer_service",
    });
    const user = await getFirebaseAdmin().auth.getUser(uid);
    expect(user.customClaims?.role).toBe("customer_service");
    await expect(people.changeRole(admin, admin.uid, "super_admin")).rejects.toMatchObject({
      code: "forbidden",
    });
    await expect(people.revokeSessions(admin, admin.uid)).rejects.toMatchObject({
      code: "conflict",
    });
    const invites = await db.collection("emailOutbox").where("kind", "==", "staff_invite").get();
    expect(invites.size).toBeGreaterThan(0);
    // The invitation opens Texora's own "Choose a new password" page.
    const html = invites.docs.find((d) => d.data().to === "new.agent@texora.test")?.data().html;
    expect(html).toMatch(/\/auth\/reset-password\?oobCode=/);
  });

  it("never turns a shopper's account into a staff account", async () => {
    const { auth } = getFirebaseAdmin();
    const shopper = await auth.createUser({ email: "shopper.not.staff@texora.test" });
    await auth.setCustomUserClaims(shopper.uid, { role: "customer" });
    await expect(
      people.inviteStaff(admin, {
        email: "shopper.not.staff@texora.test",
        firstName: "Shop",
        lastName: "Per",
        role: "customer_service",
      }),
    ).rejects.toMatchObject({ code: "conflict", message: people.SEPARATE_ACCOUNT_MESSAGE });
    await expect(people.changeRole(admin, shopper.uid, "merchandiser")).rejects.toMatchObject({
      code: "forbidden",
    });
    expect((await auth.getUser(shopper.uid)).customClaims?.role).toBe("customer");
    // Someone already on the team is pointed to the role list instead.
    await expect(
      people.inviteStaff(admin, {
        email: "new.agent@texora.test",
        firstName: "New",
        lastName: "Agent",
        role: "fulfillment",
      }),
    ).rejects.toMatchObject({ message: /already on the team/ });
  });

  it("validates settings before saving", async () => {
    const settings = seed.settings;
    await expect(
      site.updateSettings(admin, {
        freeShippingThreshold: settings.freeShippingThreshold,
        shippingRates: settings.shippingRates,
        refundLimits: settings.refundLimits,
        reservationMinutes: settings.reservationMinutes,
        loyalty: { ...settings.loyalty, tierThresholds: { enthusiast: 100_000, icon: 50_000 } },
        features: settings.features,
      }),
    ).rejects.toMatchObject({ code: "conflict" });
  });

  it("never saves a page with an invalid module", async () => {
    const page = await site.getPage("home");
    if (!page) throw new Error("no home page");
    const broken = [{ ...page.modules[0], data: { headline: "" } }];
    await expect(
      site.savePage(admin, "home", {
        title: page.title,
        status: page.status,
        seo: page.seo,
        modules: broken as never,
      }),
    ).rejects.toMatchObject({ code: "conflict" });
    await site.savePage(admin, "home", {
      title: page.title,
      status: page.status,
      seo: page.seo,
      modules: [...page.modules, site.moduleTemplate("storyBlock")],
    });
    expect((await site.getPage("home"))?.modules.length).toBe(page.modules.length + 1);
  });
});

describe("customer emails from the back office", () => {
  async function outbox(kind: string, ref: string) {
    const snap = await db
      .collection("emailOutbox")
      .where("kind", "==", kind)
      .where("ref", "==", ref)
      .get();
    return snap.docs.map((d) => d.data() as { to: string; subject: string; text: string });
  }

  it("tells the customer when parcels ship and when the order arrives", async () => {
    const id = await cloneOrder("seed-order-placed");
    const order = await getOrder(id);
    const [a, b] = order?.lines ?? [];
    if (!order || !a || !b) throw new Error("expected two lines");
    expect(
      await orderService.addShipment(admin, id, {
        carrier: "Bosta",
        trackingNumber: "BS1",
        skus: [a.sku],
      }),
    ).toEqual({ emailed: true });
    await orderService.addShipment(admin, id, {
      carrier: "Bosta",
      trackingNumber: "BS2",
      skus: [b.sku],
    });
    const shipped = await outbox("order_shipped", id);
    expect(shipped.map((m) => m.subject).sort()).toEqual([
      `Part of your Texora order ${order.number} is on its way`,
      `Your Texora order ${order.number} is on its way`,
    ]);
    expect(shipped.every((m) => m.to === order.email)).toBe(true);
    const full = shipped.find((m) => m.subject.startsWith("Your"));
    expect(full?.text).toContain("BS2");
    expect(full?.text).toContain(b.name);
    // Pay on delivery: the amount to have ready.
    expect(full?.text).toContain("To pay on delivery");

    expect(await orderService.markDelivered(admin, id)).toEqual({ emailed: true });
    const [delivered] = await outbox("order_delivered", id);
    expect(delivered?.text).toContain("within 15 days");
  });

  it("explains a cancellation, with one email that includes the refund", async () => {
    const unpaid = await cloneOrder("seed-order-placed");
    await orderService.cancelOrder(admin, unpaid, "Out of stock in the warehouse");
    const [notCharged] = await outbox("order_cancelled", unpaid);
    expect(notCharged?.text).toContain("You haven't been charged for it.");
    // The staff reason stays internal.
    expect(notCharged?.text).not.toContain("warehouse");

    const template = seed.orders.find((o) => o.id === "seed-order-placed");
    if (!template) throw new Error("No seed order");
    const paid = await cloneOrder("seed-order-placed", {
      payments: [
        { provider: "cod", ref: "it-cod-c", amount: template.totals.total, status: "captured" },
      ],
    });
    await orderService.cancelOrder(admin, paid, "Customer asked");
    const [refunded] = await outbox("order_cancelled", paid);
    expect(refunded?.text).toContain("We've refunded");
    expect(refunded?.text).toContain("Arranged by our team");
    expect(await outbox("order_refunded", paid)).toHaveLength(0);
  });

  it("emails a refund once, even when the same refund is retried", async () => {
    const id = await cloneOrder("seed-order-delivered");
    const first = await orderService.refundOrder(admin, id, 5_000, "Goodwill", {
      refundId: "it-r1",
    });
    expect(first.emailed).toBe(true);
    const again = await orderService.refundOrder(admin, id, 5_000, "Goodwill", {
      refundId: "it-r1",
    });
    expect(again.emailed).toBe(false);
    const mail = await outbox("order_refunded", id);
    expect(mail).toHaveLength(1);
    // Plain-text versions print headings in capitals.
    expect(mail[0]?.text).toMatch(/your refund is on its way/i);
    expect(mail[0]?.text).not.toContain("Goodwill");
  });

  it("covers each step of a return: declined, approved, received and refunded", async () => {
    const id = await cloneOrder("seed-order-delivered");
    const order = await getOrder(id);
    const line = order?.lines.find((l) => !l.finalSale);
    if (!order || !line) throw new Error("no line");
    const request = {
      lines: [{ sku: line.sku, quantity: 1, reason: "changed_mind" as const }],
      method: "mail" as const,
      refundTo: "original" as const,
    };

    const declined = await requestReturn(order, request);
    await db.collection("returns").doc(declined.returnId).update({ status: "requested" });
    await returnService.decideReturn(admin, declined.returnId, "denied", "The tags were removed");
    const [no] = await outbox("return_declined", declined.returnId);
    expect(no?.text).toContain("The tags were removed");
    expect(no?.text).toContain(line.name);

    const accepted = await requestReturn(order, request);
    await db.collection("returns").doc(accepted.returnId).update({ status: "requested" });
    await returnService.decideReturn(admin, accepted.returnId, "approved", "");
    // One instructions email on request, one more on approval.
    expect(await outbox("return_instructions", accepted.returnId)).toHaveLength(2);

    await returnService.receiveReturn(admin, accepted.returnId, {
      conditions: {},
      location: "online",
    });
    const [received] = await outbox("return_received", accepted.returnId);
    expect(received?.text).toContain("to your original payment method");

    const refunded = await returnService.refundReturn(admin, accepted.returnId);
    expect(refunded.emailed).toBe(true);
    const [money] = await outbox("return_refunded", accepted.returnId);
    expect(money?.text).toContain("Arranged by our team");
    // The return's email is the only one: no separate order refund email.
    expect(await outbox("order_refunded", id)).toHaveLength(0);
  });
});
