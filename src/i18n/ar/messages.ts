import type { Catalogue } from "../translate";

/**
 * Form validation and server messages a shopper can see. Server Actions
 * translate them on the way out (runAction); fields and form messages
 * translate them on screen.
 */
export const messages: Catalogue = {
  // Shared
  "Check the highlighted fields": "راجع الخانات المعلّمة",
  "Something went wrong. Please try again.": "حصلت مشكلة. جرّب تاني.",
  "Please sign in to continue": "سجّل دخول عشان تكمّل",
  "You don't have access to do that": "مش مسموحلك تعمل ده",
  "Sign in to continue.": "سجّل دخول عشان تكمّل.",
  "Too many attempts. Wait a minute and try again.": "محاولات كتير. استنى دقيقة وجرّب تاني.",
  "Please sign in again": "سجّل دخول تاني من فضلك",
  "Sign-in could not be verified": "معرفناش نتأكد من تسجيل الدخول",
  "This account is disabled": "الحساب ده متوقّف",

  // Account forms
  "The passwords don't match": "كلمتين السر مش زي بعض",
  "Enter an Egyptian mobile number, e.g. 010 1234 5678":
    "اكتب رقم موبايل مصري، مثلاً 010 1234 5678",
  "Enter an email address like name@example.com": "اكتب إيميل زي name@example.com",
  "Enter a password": "اكتب كلمة سر",
  "Enter your password": "اكتب كلمة السر",
  "Enter your current password": "اكتب كلمة السر الحالية",
  "Use 30 characters or fewer": "استخدم ٣٠ حرف أو أقل",
  "Use 40 characters or fewer": "استخدم ٤٠ حرف أو أقل",
  "Enter a first name": "اكتب الاسم الأول",
  "Enter a last name": "اكتب اسم العيلة",
  "Enter an address": "اكتب العنوان",
  "Enter a city": "اكتب المدينة",
  "Choose a governorate": "اختار المحافظة",
  "We couldn't find your account.": "مش لاقيين حسابك.",
  "We couldn't find that address.": "مش لاقيين العنوان ده.",
  "You can save up to 20 addresses. Remove one first.": "تقدر تحفظ لحد ٢٠ عنوان. شيل واحد الأول.",
  "That password isn't right.": "كلمة السر دي مش صح.",
  "Too many sign-ups from here. Try again later.": "تسجيلات كتير من هنا. جرّب تاني بعدين.",
  "Too many attempts. Wait a few minutes and try again.":
    "محاولات كتير. استنى كام دقيقة وجرّب تاني.",
  "This account has been disabled. Contact us for help.": "الحساب ده اتوقّف. كلّمنا عشان نساعدك.",
  "Too many requests. Wait a while and try again.": "طلبات كتير. استنى شوية وجرّب تاني.",
  "That reset link has expired. Request a new one.": "لينك التغيير ده انتهى. اطلب لينك جديد.",
  "You're already a member.": "انت عضو بالفعل.",
  "This account can't join rewards.": "الحساب ده مينفعش يشترك في المكافآت.",
  "That email and password don't match. Check them and try again.":
    "الإيميل وكلمة السر مش متطابقين. راجعهم وجرّب تاني.",
  "Too many attempts. Wait 15 minutes or reset your password.":
    "محاولات كتير. استنى ١٥ دقيقة أو غيّر كلمة السر.",
  "An account with this email already exists. Sign in, or reset your password if you've forgotten it.":
    "فيه حساب بالإيميل ده بالفعل. سجّل دخول، أو غيّر كلمة السر لو نسيتها.",
  "Sign in to join rewards.": "سجّل دخول عشان تشترك في المكافآت.",
  "This account can't become a merchant": "الحساب ده مينفعش يبقى تاجر",
  "This is a Texora team account. Sign in from the back office sign-in instead.":
    "ده حساب من فريق تكسورا. سجّل دخول من صفحة دخول الإدارة.",
  "This is a merchant account. Sign in from the merchant sign-in instead.":
    "ده حساب تاجر. سجّل دخول من صفحة دخول التجار.",
  "This sign-in is for merchants. Shoppers sign in from the shop's Sign in page.":
    "الدخول ده للتجار. العملاء بيسجّلوا دخول من صفحة تسجيل الدخول في المتجر.",
  "Use at least 12 characters": "استخدم ١٢ حرف على الأقل",
  "That password is too common — try a phrase only you would use":
    "كلمة السر دي منتشرة قوي — جرّب جملة محدش يستخدمها غيرك",
  "Add a few more words or characters to make it stronger": "زوّد كام كلمة أو حرف عشان تبقى أقوى",
  "Use 128 characters or fewer": "استخدم ١٢٨ حرف أو أقل",

  // Checkout and orders
  "We deliver within Egypt only": "بنوصّل جوه مصر بس",
  "Enter a valid email address": "اكتب إيميل صحيح",
  "We couldn't find an order with that number and email. Check both and try again.":
    "مش لاقيين طلب بالرقم والإيميل دول. راجعهم وجرّب تاني.",
  "We couldn't find that order": "مش لاقيين الطلب ده",
  "Order numbers look like TX-100482": "أرقام الطلبات شكلها كده TX-100482",
  "Enter the email you used at checkout": "اكتب الإيميل اللي دفعت بيه",
  "Your bag has changed: some items are no longer available in that quantity. Please review it.":
    "شنطتك اتغيّرت: فيه منتجات مبقتش متاحة بالكمية دي. راجعها من فضلك.",
  "Sign in as a rewards member to use rewards": "سجّل دخول كعضو مكافآت عشان تستخدمها",
  "Card payments are unavailable right now": "الدفع بالكارت مش متاح دلوقتي",
  "Cash on delivery is unavailable": "الدفع عند الاستلام مش متاح",
  "Your gift card balance has changed. Please re-apply it.":
    "رصيد كارت الهدية اتغيّر. طبّقه تاني من فضلك.",
  "Your rewards balance has changed. Please choose again.":
    "رصيد المكافآت اتغيّر. اختار تاني من فضلك.",
  "Online payments are not configured": "الدفع أونلاين مش متاح",
  "The payment provider didn't accept the request": "شركة الدفع مقبلتش الطلب",
  "That gift card can't be used. Check the number and try again.":
    "كارت الهدية ده مينفعش يتستخدم. راجع الرقم وجرّب تاني.",
  "Too many codes tried. Wait 15 minutes and try again.":
    "جرّبت أكواد كتير. استنى ١٥ دقيقة وجرّب تاني.",
  "Choose a delivery method": "اختار طريقة التوصيل",
  "Select a size to add this to your bag": "اختار مقاس عشان تضيفه للشنطة",

  // Returns
  "This order can't be refunded": "الطلب ده مينفعش يترد",
  "Enter an amount above zero": "اكتب مبلغ أكبر من صفر",
  "That's more than is left to refund": "ده أكتر من المتبقّي للاسترداد",
  "Choose a store that accepts returns": "اختار فرع بيقبل المرتجعات",

  // Gift cards
  "We couldn't find that gift card. Check the number and try again.":
    "مش لاقيين كارت الهدية ده. راجع الرقم وجرّب تاني.",
  "Choose a delivery date within the next year": "اختار يوم إرسال خلال السنة الجاية",
  "Enter the full gift card number": "اكتب رقم كارت الهدية كامل",
  "Gift cards start at EGP 250": "كروت الهدايا بتبدأ من ٢٥٠ جنيه",
  "Gift cards go up to EGP 25,000": "كروت الهدايا لحد ٢٥٬٠٠٠ جنيه",
  "Enter the recipient's name": "اكتب اسم الشخص",
  "Enter the recipient's email": "اكتب إيميل الشخص",
  "Enter your name": "اكتب اسمك",
  "Enter your email for the receipt": "اكتب إيميلك عشان الإيصال",
  "Keep your message under 300 characters": "خلّي رسالتك أقل من ٣٠٠ حرف",
  "Choose a delivery date": "اختار يوم الإرسال",
  "Gift cards can only be bought by card, and card payments are unavailable right now.":
    "كروت الهدايا بتتشترى بالكارت بس، والدفع بالكارت مش متاح دلوقتي.",
  "This gift card has already been paid for": "كارت الهدية ده اتدفع بالفعل",

  // Help, newsletter, alerts
  "Please confirm you'd like to receive emails": "أكّد إنك عايز توصلك إيميلات",
  "Tell us a little more (at least 10 characters)": "قولنا تفاصيل أكتر شوية (١٠ حروف على الأقل)",
  "Keep your message under 2,000 characters": "خلّي رسالتك أقل من ٢٬٠٠٠ حرف",
  "This link isn't valid. Use the link in your email.":
    "اللينك ده مش صالح. استخدم اللينك اللي في الإيميل.",
  "Choose a topic": "اختار موضوع",

  // Reviews
  "Please sign in to write a review": "سجّل دخول عشان تكتب تقييم",
  "This product is no longer available": "المنتج ده مبقاش متاح",
  "Review not found": "التقييم مش موجود",
  "Add a short title": "اكتب عنوان قصير",
  "Tell us a little more (at least 20 characters)": "قولنا تفاصيل أكتر شوية (٢٠ حرف على الأقل)",
};
