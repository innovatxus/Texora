import type { Catalogue } from "../translate";

/** Shop sales analytics, the market view, and the team's marketplace analytics. */
export const analytics: Catalogue = {
  // Shared
  Period: "المدة",
  "{days} days": "{days} يوم",
  "No earlier sales to compare": "مفيش مبيعات قبل كده نقارن بيها",
  "{change} vs previous {days} days": "{change} مقارنة بالـ{days} يوم اللي قبلها",
  "Net sales": "صافي المبيعات",
  "Items sold": "القطع المتباعة",
  Returned: "المرتجع",
  "Sales per day": "المبيعات في اليوم",
  "Why items came back": "ليه القطع رجعت",
  "No returns in this period.": "مفيش مرتجعات في المدة دي.",
  "Where shoppers are": "العملاء فين",
  Growth: "النمو",
  Share: "النسبة",

  // Merchant: own sales
  "Your shop's sales in the last {days} days, and how the market is moving.":
    "مبيعات محلك في آخر {days} يوم، والسوق ماشي إزاي.",
  "Your sales": "مبيعاتك",
  "Your earnings": "أرباحك",
  "After the {percent}% commission ({amount})": "بعد عمولة {percent}٪ ({amount})",
  "{count} items came back": {
    zero: "مفيش قطع رجعت",
    one: "قطعة واحدة رجعت",
    two: "قطعتين رجعوا",
    few: "{count} قطع رجعت",
    other: "{count} قطعة رجعت",
  },
  "No sales in this period yet. Sales appear here as soon as shoppers order.":
    "لسه مفيش مبيعات في المدة دي. المبيعات بتظهر هنا أول ما العملاء يطلبوا.",
  "Your sales per day": "مبيعاتك في اليوم",
  "Best sellers": "الأكثر مبيعاً",
  "Nothing sold in this period.": "متباعش حاجة في المدة دي.",
  Sold: "اتباع",
  "Shoppers waiting for a restock": "عملاء مستنيين المنتج يرجع",
  "Sold-out sizes shoppers asked to hear about. Restock these first.":
    "مقاسات خلصت والعملاء طلبوا نبلغهم لما ترجع. رجّعها الأول.",
  "Nobody is waiting for a restock.": "محدش مستني منتج يرجع.",
  "{size}: {count} waiting": "{size}: {count} مستنيين",
  "Where it ships": "بيتشحن فين",
  "Sales, last 30 days": "المبيعات، آخر ٣٠ يوم",
  "See analytics": "شوف التحليلات",

  // Merchant: the market
  "The market": "السوق",
  "Every shop on Texora in the last {days} days, anonymised: a figure shows only where at least {shops} shops sell, and never another shop's name or sales. Updated every hour.":
    "كل المحلات على تكسورا في آخر {days} يوم، من غير أسماء: الرقم بيظهر بس لما يكون فيه {shops} محلات على الأقل بتبيع، ومش هتشوف أبداً اسم محل تاني أو مبيعاته. بيتحدّث كل ساعة.",
  "Not enough shops have sold in this period to show the market without revealing anyone's sales. Try a longer period.":
    "مفيش محلات كفاية باعت في المدة دي عشان نوريك السوق من غير ما نكشف مبيعات حد. جرّب مدة أطول.",
  "Orders across Texora": "الطلبات على تكسورا كلها",
  "Shops with sales": "محلات عندها مبيعات",
  "Your categories": "أقسامك",
  "How each category you sell in is doing, and where your prices sit against the market's typical price.":
    "كل قسم بتبيع فيه ماشي إزاي، وأسعارك فين مقارنة بالسعر المعتاد في السوق.",
  "Top categories": "أكتر الأقسام مبيعاً",
  "No category has enough shops selling yet to show it without revealing anyone's sales.":
    "لسه مفيش قسم فيه محلات كفاية بتبيع عشان نعرضه من غير ما نكشف مبيعات حد.",
  "What shoppers buy most across Texora, and how fast it's growing.":
    "العملاء بيشتروا إيه أكتر على تكسورا، وبيزيد بسرعة قد إيه.",
  "Prices that sell in {category}": "الأسعار اللي بتتباع في {category}",
  "Share of items sold in each price range.": "نسبة القطع المتباعة في كل فئة سعر.",
  "Sizes that sell in {category}": "المقاسات اللي بتتباع في {category}",
  "Colours that sell in {category}": "الألوان اللي بتتباع في {category}",
  "Sizes in demand": "المقاسات المطلوبة",
  "Share of sales": "نسبة المبيعات",
  "Typical price": "السعر المعتاد",
  "Your typical price": "سعرك المعتاد",
  "Your share": "نسبتك",
  "Under EGP {amount}": "أقل من {amount} ج.م",
  "EGP {amount} and up": "{amount} ج.م وأكتر",
  "EGP {from}–{to}": "{from}–{to} ج.م",

  // Back office
  "Marketplace analytics": "تحليلات السوق",
  "Sales across every shop in the last {days} days.": "المبيعات في كل المحلات في آخر {days} يوم.",
  "Commission earned": "العمولة المكتسبة",
  "{percent}% of merchants' net sales": "{percent}٪ من صافي مبيعات التجار",
  "Merchants with sales": "تجار عندهم مبيعات",
  "{refunded} refunded": "{refunded} اترجعوا",
  "Net sales per day": "صافي المبيعات في اليوم",
  "Sales per merchant": "المبيعات لكل تاجر",
  "Sales per category": "المبيعات لكل قسم",
  "Deleted shop": "محل اتمسح",
};
