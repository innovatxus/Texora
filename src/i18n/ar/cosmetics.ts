/**
 * The Cosmetics department and the Accessories section: names, editor text
 * and filter values. Each value is listed once; the storefront filters show
 * it title-cased ("Eau De Parfum"), so both spellings get the same Arabic.
 */
const VALUES: Record<string, string> = {
  // Makeup
  foundation: "فاونديشن",
  concealer: "كونسيلر",
  powder: "بودرة",
  primer: "برايمر",
  blush: "بلاشر",
  bronzer: "برونزر",
  highlighter: "هايلايتر",
  eyeshadow: "ظلال عيون",
  eyeliner: "آيلاينر",
  mascara: "ماسكرا",
  brows: "حواجب",
  lipstick: "روج",
  "lip gloss": "ليب جلوس",
  "lip liner": "محدد شفايف",
  "nail polish": "مانيكير",
  "setting spray": "سبراي تثبيت",
  "makeup set": "طقم ميك أب",
  matte: "مطفي",
  satin: "ساتان",
  natural: "طبيعي",
  dewy: "ديوي (لامع)",
  shimmer: "شيمر",
  // Skincare
  cleanser: "غسول",
  toner: "تونر",
  serum: "سيروم",
  moisturiser: "مرطب",
  sunscreen: "صن بلوك",
  "face mask": "ماسك للوش",
  "eye cream": "كريم للعين",
  exfoliator: "مقشّر",
  "face oil": "زيت للوش",
  "lip care": "عناية بالشفايف",
  "skincare set": "طقم عناية بالبشرة",
  "all skin types": "كل أنواع البشرة",
  dry: "جاف",
  oily: "دهني",
  combination: "مختلط",
  sensitive: "حساس",
  // Fragrance
  "eau de parfum": "أو دو بارفان",
  "eau de toilette": "أو دو تواليت",
  "perfume oil": "زيت برفان",
  "body mist": "بادي ميست",
  "oud & bakhoor": "عود وبخور",
  "gift set": "طقم هدية",
  woody: "خشبي",
  oriental: "شرقي",
  fresh: "منعش",
  citrus: "حمضيات",
  sweet: "حلو",
  musk: "مسك",
  // Hair care
  shampoo: "شامبو",
  conditioner: "بلسم",
  "hair mask": "ماسك للشعر",
  "hair oil": "زيت للشعر",
  styling: "تصفيف",
  "hair colour": "صبغة شعر",
  "hair set": "طقم للشعر",
  "all hair types": "كل أنواع الشعر",
  curly: "كيرلي",
  "colour-treated": "مصبوغ",
  // Bath & body
  "body wash": "شاور جل",
  soap: "صابون",
  "body lotion": "لوشن للجسم",
  "body oil": "زيت للجسم",
  "body scrub": "سكراب للجسم",
  "hand cream": "كريم للإيدين",
  deodorant: "مزيل عرق",
  // Tools
  "makeup brushes": "فرش ميك أب",
  sponges: "إسفنج ميك أب",
  "hair tools": "أدوات للشعر",
  "nail tools": "أدوات للضوافر",
  mirrors: "مرايات",
  "makeup bags": "شنط ميك أب",
  // Grooming
  "beard care": "عناية بالدقن",
  shaving: "حلاقة",
  aftershave: "أفتر شيف",
  "face care": "عناية بالوش",
  "hair styling": "تصفيف الشعر",
  "grooming set": "طقم عناية",
};

/** How the storefront filters spell a value (lib/catalog/listing `titleCase`). */
const facetSpelling = (value: string) =>
  value.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const cosmetics: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(VALUES).flatMap(([value, arabic]) => [
      [value, arabic],
      [facetSpelling(value), arabic],
    ]),
  ),

  // Departments, menus and pages
  Cosmetics: "مستحضرات تجميل",
  "Shop all cosmetics": "تسوّق كل مستحضرات التجميل",
  "Cosmetics sale": "تخفيضات مستحضرات التجميل",
  "Cosmetics, skincare and fragrance": "مستحضرات تجميل وعناية بالبشرة وبرفانات",
  "Shop all accessories": "تسوّق كل الإكسسوارات",
  Everything: "كل حاجة",
  Beauty: "الجمال",
  More: "المزيد",
  Makeup: "ميك أب",
  Skincare: "العناية بالبشرة",
  Fragrance: "برفانات",
  "Hair care": "العناية بالشعر",
  "Bath & body": "الاستحمام والجسم",
  "Beauty tools": "أدوات التجميل",
  "Men's grooming": "عناية الرجالي",
  "Bags, belts, scarves, sunglasses, jewellery and watches for women and men.":
    "شنط وأحزمة وإيشاربات ونضارات شمس ومجوهرات وساعات للحريمي والرجالي.",
  "Women's bags": "شنط حريمي",
  "Women's jewellery & watches": "مجوهرات وساعات حريمي",
  "Men's bags": "شنط رجالي",
  "Men's watches & jewellery": "ساعات ومجوهرات رجالي",

  // Footer and partner pages
  Partners: "الشركاء",
  "All partners": "كل الشركاء",
  "Services that work with {name} to help merchants sell.":
    "خدمات بتشتغل مع {name} عشان تساعد التجار يبيعوا.",
  "Learn more": "اعرف أكتر",
  "AI product photography": "تصوير منتجات بالذكاء الاصطناعي",
  "Studio-quality product photos from your phone, made with AI.":
    "صور منتجات بجودة استوديو من موبايلك، بالذكاء الاصطناعي.",
  "Shot Studio is Texora's product photography partner: an AI photo studio app for people who sell online. Take a photo of your product with your phone and turn it into a clean, professional shot ready for your listing.":
    "شوت ستوديو شريك تكسورا في تصوير المنتجات: تطبيق استوديو تصوير بالذكاء الاصطناعي للي بيبيعوا أونلاين. صوّر منتجك بموبايلك وحوّله لصورة نضيفة واحترافية جاهزة لإعلانك.",
  "Clear, well-lit photos help shoppers choose with confidence. Make your photos in Shot Studio, then add them to your products in the Texora merchant portal.":
    "الصور الواضحة والمنوّرة كويس بتساعد المشترين يختاروا وهم واثقين. اعمل صورك على شوت ستوديو، وبعدين ضيفها لمنتجاتك من بوابة التجار في تكسورا.",
  "Background removal and clean studio-white backgrounds":
    "شيل الخلفية وخلفيات بيضا نضيفة زي الاستوديو",
  "Ghost mannequin and virtual model shots for clothing":
    "صور مانيكان مخفي وموديلز افتراضيين للهدوم",
  "Object removal, backdrops and natural shadows": "شيل الحاجات الزيادة وخلفيات وظلال طبيعية",
  "Photos ready to add to your Texora listings": "صور جاهزة تضيفها لإعلاناتك على تكسورا",
  "By {publisher}": "من {publisher}",
  "What you get": "هتاخد إيه",
  "Get the {name} app": "نزّل تطبيق {name}",
  "Download it from your phone's app store to get started.":
    "نزّله من متجر التطبيقات على موبايلك وابدأ.",
  "Download on the App Store": "نزّله من App Store",
  "Get it on Google Play": "نزّله من Google Play",

  // Filters
  Finish: "اللمسة النهائية",
  "Skin type": "نوع البشرة",
  Scent: "نوع الريحة",
  "Hair type": "نوع الشعر",

  // Product page and editor
  "How to use & ingredients": "طريقة الاستخدام والمكونات",
  "One line each: how to apply it, key ingredients, skin or hair type, and how to store it.":
    "كل معلومة في سطر: طريقة الاستخدام، أهم المكونات، نوع البشرة أو الشعر، وطريقة التخزين.",
  "Your lines": "السطور بتاعتك",
  "None yet: write your first line.": "لسه مفيش: اكتب أول سطر.",
  "Line {value1}": "سطر {value1}",
  "line {i}": "سطر {i}",
  "Add a line": "ضيف سطر",
};
