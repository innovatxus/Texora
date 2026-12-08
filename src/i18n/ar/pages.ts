import type { Catalogue } from "../translate";

/** Shop pages: checkout, account, auth, orders, gift cards, help. */
export const pages: Catalogue = {
  // Checkout
  Checkout: "إتمام الشراء",
  Payment: "الدفع",
  "Review your order": "راجع طلبك",
  "Shipping address": "عنوان التوصيل",
  "Secure checkout": "دفع آمن",
  "Back to bag": "ارجع للشنطة",
  ". Need help? Call (212) 555-0141 or visit our":
    ". محتاج مساعدة؟ كلّمنا على (212) 555-0141 أو زور",
  "help centre": "مركز المساعدة",
  "Order confirmation": "تأكيد الطلب",
  "Your items are held for 15 minutes while you pay.": "محجوزينلك المنتجات ١٥ دقيقة لحد ما تدفع.",
  "Order {confirmed}": "الطلب {confirmed}",
  cancelled: "اتلغى",
  confirmed: "اتأكد",
  "This order was cancelled": "الطلب ده اتلغى",
  "Thank you, {firstName}": "شكراً يا {firstName}",
  "Your order number is": "رقم طلبك",
  ". We've emailed a confirmation to": ". بعتنا تأكيد على",
  "{value1}: arriving {value2} – {value3}": "{value1}: يوصل من {value2} لـ {value3}",
  "Track your order": "تابع طلبك",
  "Follow its progress and start a return from your order page. We've also emailed you the link.":
    "تقدر تتابع طلبك وتبدأ مرتجع من صفحة الطلب. وبعتنالك اللينك على الإيميل كمان.",
  "Track this order": "تابع الطلب ده",

  // Listing pages
  "'s": "",
  "Shop all {toLowerCase}": "تسوّق كل {toLowerCase}",

  // Account
  Addresses: "العناوين",
  "Your default shipping address is filled in for you at checkout.":
    "عنوان التوصيل الأساسي بيتكتب لوحده وانت بتدفع.",
  "%s · Your account": "%s · حسابك",
  "Your account": "حسابك",
  "Hello, {firstName}": "أهلاً يا {firstName}",
  Hello: "أهلاً",
  Orders: "الطلبات",
  "You haven't placed an order yet. Orders you place while signed in appear here.":
    "لسه ماطلبتش حاجة. الطلبات اللي بتعملها وانت مسجّل دخول هتظهر هنا.",
  "Checked out as a guest?": "طلبت من غير حساب؟",
  "Find a guest order": "دوّر على طلب ضيف",
  Order: "طلب",
  "View order": "اعرض الطلب",
  Invoice: "الفاتورة",
  "for {number}": "للطلب {number}",
  "Older orders": "طلبات أقدم",
  "{count} items": {
    zero: "مفيش منتجات",
    one: "منتج واحد",
    two: "منتجين",
    few: "{count} منتجات",
    many: "{count} منتج",
    other: "{count} منتج",
  },
  Overview: "نظرة عامة",
  "Account overview": "نظرة على حسابك",
  "Recent orders": "آخر الطلبات",
  "All orders": "كل الطلبات",
  "You haven't placed an order yet.": "لسه ماطلبتش حاجة.",
  "Start shopping": "ابدأ تسوّق",
  "Default address": "العنوان الأساسي",
  "Save an address to check out faster next time.": "احفظ عنوان عشان تدفع أسرع المرة الجاية.",
  "Manage addresses": "إدارة العناوين",
  "Add an address": "أضف عنوان",
  "Payment methods": "طرق الدفع",
  "Pay by Visa, Mastercard or Meeza card, with a mobile wallet such as Vodafone Cash, or in cash when your order arrives.":
    "ادفع بكارت فيزا أو ماستركارد أو ميزة، أو بمحفظة موبايل زي فودافون كاش، أو كاش لما الطلب يوصلك.",
  "We're taking cash on delivery for now. Card and mobile wallet payments are coming soon.":
    "حالياً الدفع كاش عند الاستلام بس. الدفع بالكارت والمحافظ جاي قريب.",
  "Card and wallet payments are processed securely by Paymob. We never see or store your card number.":
    "مدفوعات الكروت والمحافظ بتتم بأمان عن طريق Paymob. إحنا عمرنا ما بنشوف أو بنحفظ رقم كارتك.",
  "Sizes & preferences": "المقاسات والتفضيلات",
  "Your details": "بياناتك",
  "Fit and sizes": "القصّة والمقاسات",
  Communication: "التواصل",
  "Your data & history": "بياناتك وسجلّك",
  Returns: "المرتجعات",
  "To start a return, open the order and choose": "عشان تبدأ مرتجع، افتح الطلب واختار",
  "Start a return": "ابدأ مرتجع",
  ". You have 30 days from delivery.": ". قدامك ٣٠ يوم من يوم الاستلام.",
  "You haven't started any returns.": "مابدأتش أي مرتجعات.",
  "Go to your orders": "روح لطلباتك",
  Return: "مرتجع",
  "Started {createdAt}": "بدأ في {createdAt}",
  "{quantity} item(s) · estimated refund": "{quantity} منتج · الاسترداد المتوقع",
  "View return": "اعرض المرتجع",
  Rewards: "المكافآت",
  "Points history": "سجل النقاط",
  "Points appear here once your first order is delivered.":
    "النقاط هتظهر هنا أول ما أول طلب ليك يتسلّم.",
  Date: "التاريخ",
  Details: "التفاصيل",
  Points: "النقاط",
  Balance: "الرصيد",
  "How rewards work": "المكافآت بتشتغل إزاي",
  "Spend points at checkout in EGP 50 steps: 500 points take EGP 50 off.":
    "استخدم النقاط وانت بتدفع كل ٥٠ جنيه: ٥٠٠ نقطة تخصم ٥٠ جنيه.",
  "Spend {enthusiast} in a year to reach": "اصرف {enthusiast} في سنة عشان توصل لمستوى",
  ", or {icon} for": "، أو {icon} لمستوى",
  ". Higher tiers earn faster:": ". المستويات الأعلى بتجمّع أسرع:",
  "{birthdayRewardPoints} bonus points on your birthday.":
    "{birthdayRewardPoints} نقطة هدية في عيد ميلادك.",
  "Earn {count} points for every EGP 1 you spend, credited when your order is delivered.": {
    one: "اكسب نقطة على كل جنيه تصرفه، بتتضاف لما طلبك يتسلّم.",
    two: "اكسب نقطتين على كل جنيه تصرفه، بيتضافوا لما طلبك يتسلّم.",
    few: "اكسب {count} نقاط على كل جنيه تصرفه، بتتضاف لما طلبك يتسلّم.",
    other: "اكسب {count} نقطة على كل جنيه تصرفه، بتتضاف لما طلبك يتسلّم.",
  },
  Security: "الأمان",
  "Change password": "غيّر كلمة السر",
  Devices: "الأجهزة",
  "Signed in on a shared computer, or lost a phone? Sign out on every device, including this one.":
    "دخلت من كمبيوتر مشترك أو موبايلك ضاع؟ اخرج من كل الأجهزة، ومنها الجهاز ده.",
  "Your data": "بياناتك",
  "Download everything we hold about you: profile, addresses, wishlist, orders, returns and rewards history, as a JSON file.":
    "نزّل كل حاجة عندنا عنك: الملف الشخصي والعناوين والمفضلة والطلبات والمرتجعات وسجل المكافآت، في ملف JSON.",
  "Download my data": "نزّل بياناتي",
  "Delete account": "امسح الحساب",
  "This removes your sign-in, profile, addresses, wishlist, saved bag and rewards points. It can't be undone. We keep order and return records as the law requires, without linking them to a profile.":
    "ده هيمسح الدخول والملف الشخصي والعناوين والمفضلة والشنطة المحفوظة ونقاط المكافآت. مينفعش ترجع فيه. بنحتفظ بسجلات الطلبات والمرتجعات زي ما القانون بيطلب، من غير ما نربطها بأي ملف شخصي.",
  "Staff and merchant accounts are closed by an administrator. Contact support.":
    "حسابات الفريق والتجار بيقفلها مسؤول. كلّم الدعم.",
  Wishlist: "المفضلة",
  "A shared wishlist": "قائمة مفضلة متشاركة",
  "Tap the heart on anything you'd like to save.": "دوس على القلب على أي حاجة عايز تحفظها.",
  "Saved items": "الحاجات المحفوظة",

  // Auth
  "Forgot your password": "نسيت كلمة السر",
  "Forgot your password?": "نسيت كلمة السر؟",
  "Enter your email and we'll send you a link to choose a new one.":
    "اكتب إيميلك وهنبعتلك لينك تختار بيه كلمة سر جديدة.",
  "Create an account": "اعمل حساب",
  "Already have an account?": "عندك حساب؟",
  "Sign in": "تسجيل الدخول",
  "Track orders, start returns, save addresses and earn {name} rewards.":
    "تابع طلباتك، ابدأ مرتجعات، احفظ عناوينك واكسب مكافآت {name}.",
  "Choose a new password": "اختار كلمة سر جديدة",
  "That reset link has expired.": "لينك التغيير ده انتهى.",
  "Request a new one": "اطلب لينك جديد",
  "You'll be signed out on every device.": "هتخرج من كل الأجهزة.",
  "Password changed. Sign in with your new password.":
    "كلمة السر اتغيّرت. ادخل بكلمة السر الجديدة.",
  "New to": "جديد على",
  "Selling on": "بتبيع على",
  "Merchant sign in": "دخول التجار",
  "Sign in to your {name} account.": "ادخل على حسابك في {name}.",

  // Bag, collections, errors
  "Your bag": "شنطتك",
  "You may also like": "ممكن يعجبك كمان",
  Collection: "مجموعة",
  "Error 500": "خطأ 500",
  "Something went wrong": "حصلت مشكلة",
  "We couldn't load this page. Please try again in a moment.":
    "معرفناش نفتح الصفحة دي. جرّب تاني كمان شوية.",
  "Reference: {code}": "رقم المرجع: {code}",
  "Go to the dashboard": "روح للوحة التحكم",

  // Gift cards
  "We email the card to the recipient on the day you choose, and send you a receipt.":
    "بنبعت الكارت بالإيميل للشخص في اليوم اللي تختاره، وبنبعتلك إيصال.",
  "Gift cards": "كروت الهدايا",
  "The easy way to get the fit right. Send an e-gift card from EGP 250 to EGP 25,000 with your own message, today or on the day that matters.":
    "أسهل طريقة تضمن بيها المقاس الصح. ابعت كارت هدية إلكتروني من ٢٥٠ لـ ٢٥٬٠٠٠ جنيه برسالتك، النهارده أو في اليوم المهم.",
  "E-gift card": "كارت هدية إلكتروني",
  "Send an e-gift card": "ابعت كارت هدية إلكتروني",
  "Check your balance": "اعرف رصيدك",
  "Enter the number from your gift card email.": "اكتب الرقم اللي في إيميل كارت الهدية.",
  "Good to know": "حاجات مهمة",
  "Use your gift card at checkout, across as many orders as you like.":
    "استخدم كارت الهدية وانت بتدفع، في أي عدد طلبات تحبه.",
  "Gift cards are valid for five years and can't be exchanged for cash.":
    "كروت الهدايا صالحة خمس سنين ومينفعش تتغيّر بفلوس.",
  "Lost your gift card email?": "إيميل كارت الهدية ضاع منك؟",
  "Contact us": "كلّمنا",
  "with the buyer's email and we'll help.": "بإيميل اللي اشترى الكارت وهنساعدك.",
  "Your e-gift card": "كارت الهدية الإلكتروني بتاعك",
  "Complete your payment": "كمّل الدفع",
  "{amount} e-gift card for": "كارت هدية إلكتروني بـ {amount} لـ",
  "Payment didn't go through": "الدفع ماتمّش",
  "You haven't been charged. Please try again.": "ماتخصمش منك حاجة. جرّب تاني.",
  "Try again": "جرّب تاني",
  "Payment received": "استلمنا الدفع",
  "Your gift is on its way": "هديتك في الطريق",
  "We emailed {recipientName}'s {value2} gift card to {recipientEmail}.":
    "بعتنا كارت الهدية بـ {value2} لـ {recipientName} على {recipientEmail}.",
  "We'll email a {value1} gift card to {recipientName} ({recipientEmail}) on {value4}.":
    "هنبعت كارت هدية بـ {value1} لـ {recipientName} ({recipientEmail}) يوم {value4}.",
  "Your receipt is on its way to": "الإيصال في الطريق لـ",
  "Continue shopping": "كمّل تسوّق",

  // Help
  "Call us": "اتصل بينا",
  Email: "الإيميل",
  Hours: "المواعيد",
  "How can we help?": "نقدر نساعدك إزاي؟",
  "Popular topics": "المواضيع الأكتر طلباً",
  "Still need help?": "لسه محتاج مساعدة؟",
  "Send us a message": "ابعتلنا رسالة",
  "We reply within one business day.": "بنرد خلال يوم عمل واحد.",
  Help: "المساعدة",

  // Sell on Texora
  "How it works": "بيشتغل إزاي",
  "What you get": "هتاخد إيه",
  Fees: "الرسوم",
  Commission: "العمولة",
  "Monthly fee": "الاشتراك الشهري",
  "Listing fee": "رسوم عرض المنتج",
  "Commission is charged on the item price of each sale. Read the":
    "العمولة بتتحسب على سعر المنتج في كل عملية بيع. اقرا",
  "merchant terms": "شروط التجار",
  Requirements: "المتطلبات",
  Questions: "أسئلة",
  "More in": "أكتر في",
  "merchant help": "مساعدة التجار",

  // Product alerts
  "Stop product alerts": "وقّف تنبيهات المنتجات",
  "This link is incomplete. Use the “Stop these emails” link in your email.":
    "اللينك ده ناقص. استخدم لينك «وقّف الإيميلات دي» اللي في الإيميل.",
  "Stop back-in-stock and price-drop alerts for": "وقّف تنبيهات رجوع المنتج ونزول السعر لـ",
  "? This doesn't affect order emails.": "؟ ده مش هيأثر على إيميلات الطلبات.",
  "Product alerts": "تنبيهات المنتجات",

  // Invoice and order pages
  Subtotal: "المجموع الفرعي",
  Discounts: "الخصومات",
  Shipping: "التوصيل",
  "Gift card": "كارت الهدية",
  "Back to order": "ارجع للطلب",
  "Billed to": "الفاتورة باسم",
  "Shipped to": "اتبعت لـ",
  Item: "المنتج",
  Qty: "الكمية",
  Price: "السعر",
  Total: "الإجمالي",
  "· Size {size} · SKU": "· مقاس {size} · كود المنتج",
  "Thank you for shopping with {brand}. Keep this invoice for your records.":
    "شكراً إنك اتسوّقت من {brand}. احتفظ بالفاتورة دي عندك.",
  "Your order": "طلبك",
  "Order {number}": "طلب {number}",
  "Placed {placedAt}": "اتعمل يوم {placedAt}",
  "Estimated delivery": "التوصيل المتوقع",
  "We're waiting for your payment.": "مستنيين الدفع.",
  "This order was cancelled. If you were charged, the refund is on its way to you.":
    "الطلب ده اتلغى. لو اتخصم منك فلوس، الاسترداد في الطريق ليك.",
  Progress: "المراحل",
  "Parcel {value1}: ": "الطرد {value1}: ",
  "Tracking number": "رقم التتبّع",
  " · Delivered {value1}": " · اتسلّم {value1}",
  " · Shipped {value1}": " · اتشحن {value1}",
  Items: "المنتجات",
  "Shipping to": "التوصيل لـ",
  Delivery: "التوصيل",
  "{Standard} delivery": "توصيل {Standard}",
  Express: "سريع",
  Standard: "عادي",
  "Free returns until": "مرتجع مجاني لحد",
  ", by courier collection or in store.": "، المندوب ياخده منك أو في الفرع.",

  // Product page
  None: "مفيش",
  Home: "الرئيسية",
  Description: "الوصف",
  "Fit & sizing": "القصّة والمقاس",
  "Available in {fits}.": "متاح بقصّة {fits}.",
  "Fabric & care": "الخامة والعناية",
  "Shipping & returns": "التوصيل والمرتجع",
  "Free standard delivery on orders over {amount}.": "توصيل عادي مجاني للطلبات فوق {amount}.",
  "Ships within {days} business days.": "بيتشحن خلال {days} أيام عمل.",
  "Free returns within 15 days by courier collection.":
    "مرتجع مجاني خلال ١٥ يوم والمندوب ياخده منك.",
  "This item is final sale and can't be returned or exchanged.":
    "المنتج ده بيع نهائي ومينفعش يترجع أو يتبدّل.",
  "{pct}% off": "خصم {pct}٪",
};
