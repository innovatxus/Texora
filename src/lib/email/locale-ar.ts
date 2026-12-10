import type { Catalogue } from "@/i18n/translate";

/** Egyptian Arabic for text only emails use (the rest comes from the site's catalogue). */
export const emailAr: Catalogue = {
  // Subjects
  "Your {brand} order {number}": "طلبك من {brand} رقم {number}",
  "Your {brand} order {number} is on its way": "طلبك من {brand} رقم {number} في الطريق",
  "Part of your {brand} order {number} is on its way":
    "جزء من طلبك من {brand} رقم {number} في الطريق",
  "Your {brand} order {number} has been delivered": "طلبك من {brand} رقم {number} اتسلّم",
  "Your {brand} order {number} has been cancelled": "طلبك من {brand} رقم {number} اتلغى",
  "Your {brand} refund for order {number}": "استرداد فلوسك من {brand} للطلب {number}",
  "An update on your {brand} return {number}": "تحديث على مرتجعك من {brand} رقم {number}",
  "We've received your {brand} return {number}": "استلمنا مرتجعك من {brand} رقم {number}",
  "Your {brand} refund for return {number}": "استرداد فلوسك من {brand} للمرتجع {number}",
  "Your {brand} return {number}": "مرتجعك من {brand} رقم {number}",
  "Your {brand} e-gift card is confirmed": "كارت الهدية الإلكتروني من {brand} اتأكد",
  "{sender} sent you a {brand} gift card": "{sender} بعتلك كارت هدية من {brand}",
  "Your {brand} store credit": "رصيدك في {brand}",
  "Welcome to {brand}": "أهلاً بيك في {brand}",
  "Reset your {brand} password": "غيّر كلمة السر بتاعتك في {brand}",
  "Back in stock: {name}": "رجع تاني: {name}",
  "Price drop: {name}": "السعر نزل: {name}",

  // Shared pieces
  "{colour} · Size {size}": "{colour} · مقاس {size}",
  "Express delivery, arriving {from} – {to}": "توصيل سريع، يوصل من {from} لـ {to}",
  "Standard delivery, arriving {from} – {to}": "توصيل عادي، يوصل من {from} لـ {to}",
  Card: "كارت",
  "Gift card / rewards": "كارت هدية / مكافآت",
  "Store credit for return {reference}. Thank you for shopping with us.":
    "رصيد في المتجر للمرتجع {reference}. شكراً إنك اتسوّقت معانا.",

  // Layout
  "You're receiving this email about your account or an order.":
    "الإيميل ده جالك بخصوص حسابك أو طلب.",
  "Merchant portal": "بوابة التجار",
  "You're receiving this email because you sell on the marketplace.":
    "الإيميل ده جالك لأنك بتبيع على المنصة.",
  "Back office": "الإدارة",
  "An internal email for the team. Please don't forward it.":
    "إيميل داخلي للفريق. من فضلك ماتبعتوش لحد.",
  "Need a hand? Reply to this email or write to": "محتاج مساعدة؟ رد على الإيميل ده أو ابعت لـ",
  "{brandName} · Cairo, Egypt": "{brandName} · القاهرة، مصر",
  "Stop these emails": "وقّف الإيميلات دي",
  "Button not working? Copy this link into your browser:":
    "الزرار مش شغّال؟ انسخ اللينك ده في المتصفح:",
  "With care,": "مع خالص الاهتمام،",
  The: "فريق",

  // Account
  Welcome: "أهلاً بيك",
  "It's good to have you, {firstName}": "منوّر يا {firstName}",
  "Your {brandName} account is ready. Considered clothing from independent shops, delivered to your door, with everything about your orders in one place.":
    "حسابك في {brandName} جاهز. هدوم متفكّر فيها من محلات مستقلة، بتوصل لحد باب بيتك، وكل حاجة عن طلباتك في مكان واحد.",
  "You're a rewards member": "انت عضو في المكافآت",
  "Every purchase earns points you can spend at checkout.":
    "كل شراء بيكسّبك نقاط تقدر تستخدمها وانت بتدفع.",
  "Go to your account": "روح لحسابك",
  "Account security": "أمان الحساب",
  "Reset your password": "غيّر كلمة السر",
  "We received a request to reset the password for your {brandName} account. Choose a new one with the button below. The link works for one hour and only once.":
    "وصلنا طلب لتغيير كلمة السر لحسابك في {brandName}. اختار كلمة سر جديدة من الزرار اللي تحت. اللينك شغّال ساعة واحدة ولمرة واحدة بس.",
  "Didn't ask for this?": "ماطلبتش ده؟",
  "You can ignore this email; your password won't change. We'll never ask for your password by email or phone.":
    "تقدر تتجاهل الإيميل ده؛ كلمة السر مش هتتغيّر. عمرنا ما هنطلب كلمة السر بالإيميل أو التليفون.",

  // Gift cards
  "From {senderName}": "من {senderName}",
  "Your store credit, {recipientName}": "رصيدك في المتجر يا {recipientName}",
  "A gift for you, {recipientName}": "هدية ليك يا {recipientName}",
  "Here's your {brandName} store credit.": "ده رصيدك في {brandName}.",
  "{senderName} sent you a {brandName} gift card.": "{senderName} بعتلك كارت هدية من {brandName}.",
  "Spend it on anything in the shop, in one go or across several orders.":
    "اصرفه على أي حاجة في المتجر، مرة واحدة أو على كذا طلب.",
  "“": "«",
  "”": "»",
  "Your code": "الكود بتاعك",
  "Valid until {expiresOn}": "صالح لحد {expiresOn}",
  "Gift card confirmed": "كارت الهدية اتأكد",
  "Thank you. Your payment is confirmed, and we'll deliver the gift card by email on the date you chose.":
    "شكراً. الدفع اتأكد، وهنبعت كارت الهدية بالإيميل في اليوم اللي اخترته.",
  "You can check its status from your account at any time.": "تقدر تتابع حالته من حسابك في أي وقت.",
  "View your purchase": "اعرض الشراء",

  // Orders
  "Order {orderNumber}": "طلب {orderNumber}",
  "Your order is confirmed and we're getting it ready. We'll email you again with tracking as soon as it ships.":
    "طلبك اتأكد وبنجهّزه. هنبعتلك إيميل تاني برقم التتبّع أول ما يتشحن.",
  "View your order": "اعرض طلبك",
  "Card refunds usually appear within 5 to 10 business days, depending on your bank.":
    "استرداد الكارت بيظهر غالباً خلال ٥ لـ ١٠ أيام عمل، حسب البنك.",
  "Your store credit code is in a separate email.": "كود رصيدك في المتجر في إيميل لوحده.",
  "We'll be in touch": "هنتواصل معاك",
  "As you paid on delivery, our customer care team will contact you to arrange how you would like to receive this amount.":
    "بما إنك دفعت عند الاستلام، فريق خدمة العملاء هيتواصل معاك عشان نتفق إزاي تستلم المبلغ ده.",
  "Your order is on its way": "طلبك في الطريق",
  "Part of your order is on its way": "جزء من طلبك في الطريق",
  "Good news,": "أخبار حلوة،",
  "Your order has left our warehouse and is with the courier.":
    "طلبك خرج من المخزن وبقى مع المندوب.",
  "Some of your items have left our warehouse. We'll email you again when the rest are on their way.":
    "جزء من منتجاتك خرج من المخزن. هنبعتلك إيميل تاني لما الباقي يبقى في الطريق.",
  "To pay on delivery: {value1}": "هتدفع عند الاستلام: {value1}",
  "Please have this amount ready for the courier when your parcel arrives.":
    "جهّز المبلغ ده للمندوب لما الطرد يوصل.",
  "In your parcel": "في الطرد بتاعك",
  "In this parcel": "في الطرد ده",
  "Your order has arrived": "طلبك وصل",
  "We hope you love it,": "نتمنى يعجبك،",
  ". Everything in your order has been delivered.": ". كل حاجة في طلبك اتسلّمت.",
  "Free returns within {returnWindowDays} days": "مرتجع مجاني خلال {returnWindowDays} يوم",
  "If something isn't right, return unworn items with their tags from your order page. We'll collect them from your door, free of charge.":
    "لو فيه حاجة مش مظبوطة، رجّع المنتجات اللي ماتلبستش وبالتيكيت من صفحة طلبك. هناخدها من عند باب بيتك ببلاش.",
  "Your order has been cancelled": "طلبك اتلغى",
  ", your order has been cancelled and won't be delivered.": "، طلبك اتلغى ومش هيتوصّل.",
  "We've refunded {value1}; here's where it's going.": "رجّعنالك {value1}؛ وده هيروح فين.",
  "You haven't been charged for it.": "ماتخصمش منك حاجة.",
  "Your refund is on its way": "فلوسك راجعة في الطريق",
  ", we've refunded": "، رجّعنالك",
  "for your whole order": "لطلبك كله",
  "towards your order": "من طلبك",

  // Product alerts
  "Back in stock": "رجع تاني",
  "Price drop": "السعر نزل",
  "It's back, and it's yours to take": "رجع تاني، ومستنيك",
  "The one you had your eye on is now for less": "اللي كان عاجبك بقى بسعر أقل",
  "Popular sizes sell quickly, so don't wait too long.":
    "المقاسات المطلوبة بتخلص بسرعة، فماتستناش كتير.",
  "We thought you'd like to know before it sells out.": "قلنا نعرّفك قبل ما يخلص.",
  "is available again": "متاح تاني",
  "Available again": "متاح تاني",
  "  ·  {saving}% off": "  ·  خصم {saving}٪",
  "Shop it now": "اشتريه دلوقتي",
  "Shop the new price": "اشتري بالسعر الجديد",

  // Returns
  "Return {returnNumber} · Order {orderNumber}": "مرتجع {returnNumber} · طلب {orderNumber}",
  "Your return is ready": "المرتجع بتاعك جاهز",
  "We've approved your return. Here's what to do next; please send the items by":
    "وافقنا على المرتجع. ده اللي هتعمله بعد كده؛ ابعت المنتجات قبل",
  "QR code for return {returnNumber}": "كود QR للمرتجع {returnNumber}",
  "Return {returnNumber}": "مرتجع {returnNumber}",
  "View your return": "اعرض المرتجع",
  "Items to return": "المنتجات اللي هترجع",
  "We can't accept this return": "مش هنقدر نقبل المرتجع ده",
  "We've reviewed your return request and we're sorry, but we're unable to accept it.":
    "راجعنا طلب المرتجع وآسفين جداً، بس مش هنقدر نقبله.",
  Why: "ليه",
  "Please keep the items and don't send them back to us.": "خلّي المنتجات معاك وماتبعتهاش لينا.",
  "Items in the request": "المنتجات في الطلب",
  "We've received your return": "استلمنا المرتجع بتاعك",
  "Your parcel has arrived and we've checked the items. Your refund":
    "الطرد وصل وراجعنا المنتجات. فلوسك",
  "as store credit": "كرصيد في المتجر",
  "to your original payment method": "على طريقة الدفع الأصلية",
  "will be on its way within 5 business days, and we'll email you when it's sent.":
    "هتكون في الطريق خلال ٥ أيام عمل، وهنبعتلك إيميل لما تتبعت.",
  "Items received": "المنتجات اللي وصلت",
  "We've refunded": "رجّعنالك",
  "for your return. Thank you for shopping with us.": "للمرتجع ده. شكراً إنك اتسوّقت معانا.",

  // Merchant emails
  "Verify your email to open your {brand} shop": "أكّد إيميلك عشان تفتح محلك على {brand}",
  "Reset your {brand} merchant password": "غيّر كلمة السر لحساب التاجر بتاعك على {brand}",
  "Part of your {brand} order {number} has shipped": "جزء من طلبك من {brand} رقم {number} اتشحن",
  "{name} is live": "{name} نزل",
  "Changes needed for {name}": "مطلوب تعديلات على {name}",
  "We've received your shop": "استلمنا محلك",
  "Your shop is live on {brand}": "محلك نزل على {brand}",
  "A few changes before your shop goes live": "كام تعديل قبل ما محلك ينزل",
  "We can't approve your shop yet": "مش هنقدر نوافق على محلك لسه",
  "Your {brand} shop has been paused": "محلك على {brand} اتوقّف",
  "Your shop is live again": "محلك نزل تاني",
  "New order {number}: {count} items to ship": {
    one: "طلب جديد {number}: منتج واحد محتاج يتشحن",
    two: "طلب جديد {number}: منتجين محتاجين يتشحنوا",
    few: "طلب جديد {number}: {count} منتجات محتاجة تتشحن",
    other: "طلب جديد {number}: {count} منتج محتاج يتشحن",
  },
  "{colour} · Size {size} · Qty {quantity}": "{colour} · مقاس {size} · الكمية {quantity}",
  "Welcome to the marketplace": "أهلاً بيك في المنصة",
  "Verify your email, {username}": "أكّد إيميلك يا {username}",
  "Thanks for registering as a {brandName} merchant. Confirm this is your email address so you can submit your shop for review and publish products.":
    "شكراً إنك سجّلت كتاجر على {brandName}. أكّد إن ده إيميلك عشان تقدر تبعت محلك للمراجعة وتنشر منتجات.",
  "Verify my email": "أكّد إيميلي",
  "We received a request to reset the password for your {brandName} merchant account. The link works for one hour and only once.":
    "وصلنا طلب لتغيير كلمة السر لحساب التاجر بتاعك على {brandName}. اللينك شغّال ساعة واحدة ولمرة واحدة بس.",
  "You can ignore this email; your password won't change. If you keep getting these, reply and let us know.":
    "تقدر تتجاهل الإيميل ده؛ كلمة السر مش هتتغيّر. لو فضلت توصلك الإيميلات دي، رد علينا وقولنا.",
  "New order": "طلب جديد",
  "You've made a sale": "بعت حاجة!",
  "Order {order} includes {count} items from your shop. Pack and ship within your processing time, then add the tracking number in the portal.":
    {
      one: "الطلب {order} فيه منتج من محلك. غلّفه واشحنه خلال مدة التجهيز، وبعدين أضف رقم التتبّع في البوابة.",
      two: "الطلب {order} فيه منتجين من محلك. غلّفهم واشحنهم خلال مدة التجهيز، وبعدين أضف رقم التتبّع في البوابة.",
      few: "الطلب {order} فيه {count} منتجات من محلك. غلّفهم واشحنهم خلال مدة التجهيز، وبعدين أضف رقم التتبّع في البوابة.",
      other:
        "الطلب {order} فيه {count} منتج من محلك. غلّفهم واشحنهم خلال مدة التجهيز، وبعدين أضف رقم التتبّع في البوابة.",
    },
  "View and ship the order": "اعرض الطلب واشحنه",
  "Some of your items have shipped. We'll email you again as the rest of your order moves.":
    "جزء من منتجاتك اتشحن. هنبعتلك إيميل تاني لما باقي طلبك يتحرّك.",
  "Review queue": "قائمة المراجعة",
  "A product is waiting for review": "فيه منتج مستني مراجعة",
  "A merchant has submitted a product to go live.": "تاجر بعت منتج عشان ينزل.",
  "Review the product": "راجع المنتج",
  "Product approved": "المنتج اتقبل",
  "Changes needed": "مطلوب تعديلات",
  "{productName} is live": "{productName} نزل",
  "A few changes to {productName}": "كام تعديل على {productName}",
  "Your product passed review and is live on {brandName}, or will be at the time you scheduled.":
    "منتجك عدّى المراجعة ونزل على {brandName}، أو هينزل في الميعاد اللي جدولته.",
  "Once it's live, shoppers find it in search and on your shop page.":
    "أول ما ينزل، العملاء هيلاقوه في البحث وفي صفحة محلك.",
  "We reviewed your product and it's nearly ready. Make these changes and submit it again:":
    "راجعنا منتجك وقرّب يجهز. اعمل التعديلات دي وابعته تاني:",
  "What to change": "المطلوب تعديله",
  Notes: "ملاحظات",
  "View your products": "اعرض منتجاتك",
  "Shop submitted": "المحل اتبعت",
  "We've received {shopName}": "استلمنا {shopName}",
  "Thank you for submitting your shop. Our merchant team is reviewing it now, and we usually reply within 1 business day.":
    "شكراً إنك بعت محلك. فريق التجار بيراجعه دلوقتي، وغالباً بنرد خلال يوم عمل.",
  "Keep going in the meantime": "كمّل وانت مستني",
  "Add your products now; they go live as soon as your shop is approved.":
    "أضف منتجاتك دلوقتي؛ هتنزل أول ما محلك يتقبل.",
  "A shop is waiting for review": "فيه محل مستني مراجعة",
  "A merchant has submitted their shop. Merchants expect a reply within 1 business day.":
    "تاجر بعت محله. التجار مستنيين رد خلال يوم عمل.",
  "Review the shop": "راجع المحل",
  "Shop approved": "المحل اتقبل",
  "Your shop is live": "محلك نزل",
  "Congratulations: {shopName} is now live on {brandName}. Products you publish appear in search and on your shop page.":
    "مبروك: {shopName} نزل دلوقتي على {brandName}. المنتجات اللي بتنشرها بتظهر في البحث وفي صفحة محلك.",
  "We've reviewed {shopName} and it's nearly there. Make these changes and submit it again:":
    "راجعنا {shopName} وقرّب يجهز. اعمل التعديلات دي وابعته تاني:",
  "Review decision": "قرار المراجعة",
  "We've reviewed {shopName} and can't approve it as it is.":
    "راجعنا {shopName} ومش هنقدر نوافق عليه بالشكل ده.",
  "Shop paused": "المحل اتوقّف",
  "Your shop has been paused": "محلك اتوقّف",
  "{shopName} is hidden from shoppers for now.": "{shopName} مخفي عن العملاء دلوقتي.",
  "Shop reinstated": "المحل رجع",
  "{shopName} is visible to shoppers again. Thank you for working with us.":
    "{shopName} ظاهر للعملاء تاني. شكراً إنك بتشتغل معانا.",
  // Seller progress emails
  Confirmed: "اتأكّد",
  Preparing: "بيتجهّز",
  "Expected delivery": "التوصيل المتوقع",
  "Your order is being prepared": "طلبك بيتجهّز",
  "Part of your order is being prepared": "جزء من طلبك بيتجهّز",
  "Part of your order has been delivered": "جزء من طلبك اتسلّم",
  "A new delivery date for your order": "ميعاد توصيل جديد لطلبك",
  "The seller has your order and is getting it ready to ship.": "البائع استلم طلبك وبيجهّزه للشحن.",
  "These items have shipped. Track them with the details below.":
    "المنتجات دي اتشحنت. تابعها بالبيانات اللي تحت.",
  "These items have arrived. We'll let you know as the rest of your order moves.":
    "المنتجات دي وصلت. هنبلّغك لما باقي طلبك يتحرّك.",
  "The seller updated when these items should reach you.":
    "البائع حدّث ميعاد وصول المنتجات دي ليك.",
  "Your {brand} order {number} is being prepared": "طلبك من {brand} رقم {number} بيتجهّز",
  "Your {brand} order {number} has shipped": "طلبك من {brand} رقم {number} اتشحن",
  "Part of your {brand} order {number} has been delivered":
    "جزء من طلبك من {brand} رقم {number} اتسلّم",
  "A new delivery date for your {brand} order {number}":
    "ميعاد توصيل جديد لطلبك من {brand} رقم {number}",
};
