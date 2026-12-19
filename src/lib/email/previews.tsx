import { createElement, type ReactElement } from "react";
import { clientEnv } from "@/lib/env/client";
import { EmailChangedEmail, PasswordChangedEmail } from "./templates/AccountSecurity";
import { CustomerPasswordResetEmail, CustomerWelcomeEmail } from "./templates/CustomerAccount";
import { GiftCardEmail, GiftCardReceiptEmail } from "./templates/GiftCard";
import { MerchantPasswordResetEmail, MerchantVerifyEmail } from "./templates/MerchantAccount";
import {
  MerchantNewOrderEmail,
  MerchantShippedEmail,
  OrderProgressEmail,
} from "./templates/MerchantOrder";
import { ProductDecisionEmail, ProductReviewRequestEmail } from "./templates/MerchantProduct";
import {
  ShopDecisionEmail,
  ShopReviewRequestEmail,
  ShopSubmittedEmail,
} from "./templates/MerchantShop";
import { OrderConfirmationEmail } from "./templates/OrderConfirmation";
import {
  OrderCancelledEmail,
  OrderDeliveredEmail,
  OrderRefundedEmail,
  OrderShippedEmail,
} from "./templates/OrderUpdates";
import { ProductAlertEmail } from "./templates/ProductAlert";
import { ReturnInstructionsEmail } from "./templates/ReturnInstructions";
import {
  ReturnDeclinedEmail,
  ReturnReceivedEmail,
  ReturnRefundedEmail,
} from "./templates/ReturnUpdates";
import { StaffInviteEmail } from "./templates/StaffInvite";

/** One sample email: a file name, a label for the index, and the element. */
export type EmailPreview = readonly [name: string, title: string, template: ReactElement];

/**
 * A realistic sample of every email, for the preview pages
 * (`npm run email:samples`) and the rendering tests. Made-up data only;
 * nothing here is ever sent to a real customer.
 */
export function emailPreviews(): EmailPreview[] {
  const url = (path: string) => new URL(path, clientEnv.NEXT_PUBLIC_SITE_URL).toString();
  const brandName = "Texora";
  const image = url("/media/hero/texora-hero-walk-poster.jpg");

  return [
    [
      "order-confirmation",
      "Thank you for your order TX-10482",
      createElement(OrderConfirmationEmail, {
        brandName,
        orderNumber: "TX-10482",
        firstName: "Nour",
        orderUrl: url("/account/orders"),
        lines: [
          { name: "Linen overshirt", detail: "Olive · M", quantity: 1, lineTotal: 189_000 },
          { name: "Pleated wide trousers", detail: "Sand · 32", quantity: 1, lineTotal: 145_000 },
        ],
        totals: {
          subtotal: 334_000,
          discount: 0,
          shipping: 0,
          tax: 41_018,
          giftCard: 0,
          rewards: 0,
          total: 334_000,
        },
        delivery: "Standard delivery to Zamalek, Cairo · 2–4 business days",
        paymentNote: "Card ending 4242",
      }),
    ],
    [
      "order-shipped",
      "Your order TX-10482 is on its way",
      createElement(OrderShippedEmail, {
        brandName,
        firstName: "Nour",
        orderNumber: "TX-10482",
        carrier: "Bosta",
        trackingNumber: "BST-889201",
        complete: true,
        items: [
          { name: "Linen overshirt", detail: "Olive · Size M", quantity: 1 },
          { name: "Pleated wide trousers", detail: "Sand · Size 32", quantity: 1 },
        ],
        dueOnDelivery: 334_000,
        orderUrl: url("/orders/lookup"),
      }),
    ],
    [
      "order-delivered",
      "Your order TX-10482 has been delivered",
      createElement(OrderDeliveredEmail, {
        brandName,
        firstName: "Nour",
        orderNumber: "TX-10482",
        returnWindowDays: 15,
        orderUrl: url("/orders/lookup"),
      }),
    ],
    [
      "order-cancelled",
      "Your order TX-10482 has been cancelled",
      createElement(OrderCancelledEmail, {
        brandName,
        firstName: "Nour",
        orderNumber: "TX-10482",
        refund: {
          amount: 334_000,
          split: { card: 300_000, giftCard: 34_000, rewards: 0, manual: 0, storeCredit: 0 },
        },
        orderUrl: url("/orders/lookup"),
      }),
    ],
    [
      "order-refunded",
      "A refund for order TX-10482",
      createElement(OrderRefundedEmail, {
        brandName,
        firstName: "Nour",
        orderNumber: "TX-10482",
        amount: 50_000,
        split: { card: 0, giftCard: 0, rewards: 0, manual: 50_000, storeCredit: 0 },
        full: false,
        orderUrl: url("/orders/lookup"),
      }),
    ],
    [
      "return-declined",
      "An update on your return RT-2201",
      createElement(ReturnDeclinedEmail, {
        brandName,
        returnNumber: "RT-2201",
        orderNumber: "TX-10482",
        reason: "The item shows signs of wear and the tags have been removed.",
        items: [{ name: "Linen overshirt", detail: "Olive · Size M", quantity: 1 }],
        returnUrl: url("/orders/lookup"),
      }),
    ],
    [
      "return-received",
      "We've received your return RT-2201",
      createElement(ReturnReceivedEmail, {
        brandName,
        returnNumber: "RT-2201",
        orderNumber: "TX-10482",
        items: [{ name: "Linen overshirt", detail: "Olive · Size M", quantity: 1 }],
        refundEstimate: 189_000,
        refundTo: "original",
        returnUrl: url("/orders/lookup"),
      }),
    ],
    [
      "return-refunded",
      "Your refund for return RT-2201",
      createElement(ReturnRefundedEmail, {
        brandName,
        returnNumber: "RT-2201",
        orderNumber: "TX-10482",
        amount: 189_000,
        card: 189_000,
        manual: 0,
        balances: 0,
        returnUrl: url("/orders/lookup"),
      }),
    ],
    [
      "store-credit",
      "Your Texora store credit",
      createElement(GiftCardEmail, {
        brandName,
        recipientName: "Nour",
        senderName: brandName,
        message: "Store credit for RT-2201. Thank you for shopping with us.",
        amount: 189_000,
        code: "TXGC-8M2P-4WQ7",
        expiresOn: "4 December 2031",
        shopUrl: url("/"),
      }),
    ],
    [
      "merchant-shop-changes",
      "Changes needed: Atelier Nour",
      createElement(ShopDecisionEmail, {
        brandName,
        shopName: "Atelier Nour",
        decision: "changes_requested",
        reasons: ["Upload a higher-resolution logo", "Add your returns policy"],
        link: url("/merchant"),
      }),
    ],
    [
      "merchant-product-approved",
      "Linen overshirt is live",
      createElement(ProductDecisionEmail, {
        brandName,
        productName: "Linen overshirt",
        decision: "approved",
        reasons: [],
        link: url("/merchant"),
      }),
    ],
    [
      "welcome",
      "Welcome to Texora",
      createElement(CustomerWelcomeEmail, {
        brandName,
        firstName: "Nour",
        rewards: true,
        link: url("/"),
      }),
    ],
    [
      "password-reset",
      "Reset your Texora password",
      createElement(CustomerPasswordResetEmail, { brandName, link: url("/auth/signin") }),
    ],
    [
      "shipped",
      "Part of your order is on the way",
      createElement(MerchantShippedEmail, {
        brandName,
        orderNumber: "TX-10482",
        carrier: "Bosta",
        trackingNumber: "BST-889201",
        link: url("/orders/lookup"),
      }),
    ],
    [
      "gift-card",
      "Karim sent you a Texora gift card",
      createElement(GiftCardEmail, {
        brandName,
        recipientName: "Nour",
        senderName: "Karim",
        message: "Happy birthday. Something considered, for you.",
        amount: 100_000,
        code: "TXGC-4F7Q-9KD2",
        expiresOn: "27 October 2031",
        shopUrl: url("/"),
      }),
    ],
    [
      "gift-card-receipt",
      "Your gift card is on its way",
      createElement(GiftCardReceiptEmail, {
        brandName,
        amount: 100_000,
        recipientName: "Nour",
        recipientEmail: "nour@example.com",
        deliverOn: "1 November 2026",
        statusUrl: url("/account"),
      }),
    ],
    [
      "back-in-stock",
      "Back in stock: Linen overshirt",
      createElement(ProductAlertEmail, {
        brandName,
        kind: "back_in_stock",
        productName: "Linen overshirt",
        productUrl: url("/"),
        imageUrl: image,
        size: "M",
        unsubscribeUrl: url("/account"),
      }),
    ],
    [
      "price-drop",
      "Price drop: Pleated wide trousers",
      createElement(ProductAlertEmail, {
        brandName,
        kind: "price_drop",
        productName: "Pleated wide trousers",
        productUrl: url("/"),
        imageUrl: image,
        oldPrice: 145_000,
        newPrice: 116_000,
        unsubscribeUrl: url("/account"),
      }),
    ],
    [
      "return-instructions",
      "Your return RT-2201",
      createElement(ReturnInstructionsEmail, {
        brandName,
        returnNumber: "RT-2201",
        orderNumber: "TX-10482",
        returnUrl: url("/account/orders"),
        method: "mail",
        qrImageUrl: url("/apple-icon.png"),
        lines: [{ name: "Linen overshirt", detail: "Olive · M", quantity: 1 }],
        refundEstimate: 189_000,
        refundTo: "original",
        deadline: "26 November 2026",
      }),
    ],
    [
      "merchant-verify",
      "Confirm your email",
      createElement(MerchantVerifyEmail, {
        brandName,
        firstName: "Mona",
        link: url(
          "/merchant/verify-email?oobCode=Sx6g586A8N62sU4pc0ghVipmFdssqD4a36zq_AZOousAAAGieAGlng",
        ),
      }),
    ],
    [
      "merchant-password-reset",
      "Reset your merchant password",
      createElement(MerchantPasswordResetEmail, { brandName, link: url("/merchant/sign-in") }),
    ],
    [
      "merchant-new-order",
      "New order TX-10482",
      createElement(MerchantNewOrderEmail, {
        brandName,
        orderNumber: "TX-10482",
        lines: [{ name: "Linen overshirt", detail: "Olive · M · Qty 1" }],
        link: url("/merchant"),
      }),
    ],
    [
      "merchant-shop-submitted",
      "We received your shop",
      createElement(ShopSubmittedEmail, {
        brandName,
        shopName: "Atelier Nour",
        link: url("/merchant"),
      }),
    ],
    [
      "merchant-shop-approved",
      "Your shop is approved",
      createElement(ShopDecisionEmail, {
        brandName,
        shopName: "Atelier Nour",
        decision: "approved",
        reasons: [],
        link: url("/merchant"),
      }),
    ],
    [
      "merchant-product-changes",
      "Changes needed: Linen overshirt",
      createElement(ProductDecisionEmail, {
        brandName,
        productName: "Linen overshirt",
        decision: "changes_requested",
        reasons: ["Add a photo of the back", "Fabric composition is missing"],
        link: url("/merchant"),
      }),
    ],
    [
      "staff-shop-review",
      "Shop waiting for review",
      createElement(ShopReviewRequestEmail, {
        brandName,
        shopName: "Atelier Nour",
        merchantEmail: "merchant@example.com",
        link: url("/admin/merchants"),
      }),
    ],
    [
      "staff-product-review",
      "Product waiting for review",
      createElement(ProductReviewRequestEmail, {
        brandName,
        productName: "Linen overshirt",
        shopName: "Atelier Nour",
        link: url("/admin/merchants"),
      }),
    ],
    [
      "staff-invite",
      "You are invited to the Texora back office",
      createElement(StaffInviteEmail, {
        brandName,
        name: "Nour",
        role: "Customer service",
        link: url("/admin/sign-in"),
      }),
    ],
    [
      "merchant-verify-no-name",
      "Confirm your email (no first name)",
      createElement(MerchantVerifyEmail, {
        brandName,
        link: url("/merchant/verify-email?oobCode=sample"),
      }),
    ],
    [
      "merchant-password-changed",
      "Your password was changed (merchant)",
      createElement(PasswordChangedEmail, {
        brandName,
        firstName: "Mona",
        audience: "merchant",
        changedAt: "15 Dec 2026, 9:41 PM EET",
        resetUrl: url("/merchant/forgot-password"),
      }),
    ],
    [
      "customer-password-changed",
      "Your password was changed (customer)",
      createElement(PasswordChangedEmail, {
        brandName,
        firstName: "Nour",
        audience: "customer",
        changedAt: "15 Dec 2026, 9:41 PM EET",
        resetUrl: url("/auth/forgot-password"),
      }),
    ],
    [
      "merchant-email-changed",
      "Your sign-in email was changed",
      createElement(EmailChangedEmail, {
        brandName,
        firstName: "Mona",
        newEmail: "mona@ateliernour.com",
        changedAt: "15 Dec 2026, 9:41 PM EET",
      }),
    ],
    [
      "order-progress-preparing",
      "Your order is being prepared",
      createElement(OrderProgressEmail, {
        brandName,
        orderNumber: "TX-10482",
        update: "preparing",
        whole: true,
        items: [{ name: "Linen overshirt", detail: "Olive · Size M", quantity: 1 }],
        link: url("/orders/lookup"),
      }),
    ],
  ];
}
