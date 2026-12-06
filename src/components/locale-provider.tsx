"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type Locale = "ar" | "en";
type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (key: string) => string };

const DICTIONARY: Record<Locale, Record<string, string>> = {
  ar: {
    "nav.games": "الألعاب", "nav.track": "تتبع الطلب", "nav.reviews": "آراء العملاء", "nav.reports": "البلاغات", "nav.help": "المساعدة",
    "home.active": "المتجر متاح", "home.title": "اشحن ألعابك المفضلة بسهولة وأمان", "home.subtitle": "اختر اللعبة والباقة المناسبة، وأرسل طلبك. الأسعار المعتمدة تظهر بوضوح قبل التأكيد.",
    "home.games": "الألعاب المتاحة", "home.packages": "الباقات", "home.order": "اطلب الآن", "home.how": "طريقة الطلب", "home.browse": "تصفح الألعاب", "home.howTitle": "ثلاث خطوات بسيطة لإتمام طلبك", "home.step1": "اختر الباقة", "home.step2": "أدخل بيانات اللعبة", "home.step3": "أرسل الطلب للمراجعة",
    "home.featured": "ألعاب مختارة", "home.allGames": "كل الألعاب", "home.packagesTitle": "الباقات المتاحة", "home.allPackages": "عرض كل الباقات", "home.why": "لماذا أمير شوب؟", "home.faq": "الأسئلة الشائعة", "home.cta": "جاهز للشحن؟", "home.ctaBody": "اختر لعبتك وباقتك، ثم أرسل طلبك لمراجعته.", "home.support": "تواصل مع الدعم", "home.step1Body": "اضغط على بطاقة الباقة لبدء الطلب، أو أضف عدة باقات إلى السلة.", "home.step2Body": "أدخل معرّف اللاعب والبيانات المطلوبة للعبة.", "home.step3Body": "أرسل الطلب للمراجعة وتأكيد طريقة الدفع.", "home.whyTitle": "طلب واضح دون مفاجآت", "home.whyBody": "نوضح السعر والخطوات قبل تأكيد الطلب، وتراجع الإدارة كل طلب قبل تنفيذه.", "home.report": "إرسال بلاغ", "home.hiddenCost": "رسوم مخفية", "home.faq1q": "هل يمكن طلب أكثر من باقة؟", "home.faq1a": "نعم، يمكنك إضافة عدة باقات إلى السلة وإرسالها في طلب واحد.", "home.faq2q": "هل أحتاج إلى إنشاء حساب؟", "home.faq2a": "لا، اختر الباقة وأدخل بيانات اللعبة ثم أرسل الطلب.", "home.faq3q": "هل السعر نهائي؟", "home.faq3a": "يجب أن يظهر السعر المعتمد قبل التأكيد. لا تدفع إذا لم يكن السعر واضحًا.", "home.faq4q": "ما البيانات المطلوبة؟", "home.faq4a": "تختلف حسب اللعبة، مثل معرّف اللاعب أو رقم المنطقة.", "home.faq5q": "متى تتم معالجة الطلب؟", "home.faq5a": "بعد مراجعة الإدارة وتأكيد الدفع وتوفر الباقة.", "home.faq6q": "كيف أدفع؟", "home.faq6a": "تظهر وسائل الدفع المعتمدة بعد تفعيلها من إدارة المتجر.", "home.faqAsk": "لم تجد إجابتك؟ اسأل الدعم", "home.gameCount": "ألعاب متاحة", "home.available": "متاح", "home.packageCount": "باقات معتمدة", "home.currency": "العملة", "home.currencyName": "أوقية موريتانية", "home.howLink": "طريقة الطلب", "home.emptyGames": "لا توجد ألعاب جاهزة حاليًا", "home.emptyGamesBody": "ستظهر الألعاب المعتمدة هنا بعد تجهيز باقاتها.", "home.emptyPackages": "الباقات قيد التجهيز", "home.emptyPackagesBody": "نراجع الأسعار والباقات بعملة الأوقية قبل فتح الطلبات.", "home.packagesNote": "ستظهر الأسعار النهائية المعتمدة هنا قبل فتح الطلبات.", "home.faqTitle": "الأسئلة الشائعة", "home.chatStore": "محادثة الدعم", "home.supportNote": "ملاحظة حول الطلب", "home.specProduct": "بطاقة الباقة", "home.specData": "بيانات اللعبة", "home.specMessage": "رسالة الطلب", "home.selectedPackage": "الباقة المختارة", "home.gameName": "اسم اللعبة", "home.enterId": "أدخل معرّف اللاعب", "home.continue": "متابعة", "home.reviewOrder": "مراجعة الطلب", "home.sendOrder": "إرسال الطلب", "home.whyPrice": "السعر واضح قبل الطلب", "home.whyPriceBody": "لا تعتمد أي دفعة قبل ظهور السعر النهائي المعتمد.", "home.whyNoAccount": "لا حاجة إلى حساب", "home.whyNoAccountBody": "ابدأ طلبك دون إنشاء حساب جديد.", "home.whyReview": "مراجعة الإدارة", "home.whyReviewBody": "تراجع الإدارة الطلب وتوفر الباقة قبل المعالجة.", "home.whyPrivacy": "حماية بياناتك", "home.whyPrivacyBody": "استخدم بيانات اللعبة المطلوبة فقط ولا تشارك كلمة مرورك.",
    "footer.description": "متجر أمير شوب للشحن الرقمي في موريتانيا.", "footer.store": "المتجر", "footer.games": "كل الألعاب", "footer.track": "تتبع الطلب", "footer.reports": "البلاغات", "footer.help": "المساعدة", "footer.rights": "جميع الحقوق محفوظة", "footer.developed": "تطوير",
    "chat.title": "مساعد أمير الذكي", "chat.welcome": "مرحبًا! أنا مساعد أمير. أستطيع مساعدتك في معرفة الألعاب والباقات وطريقة الطلب.",
  },
  en: {
    "nav.games": "Games", "nav.track": "Track order", "nav.reviews": "Reviews", "nav.reports": "Reports", "nav.help": "Help",
    "home.active": "Store is open", "home.title": "Top up your favorite games with ease", "home.subtitle": "Choose a game and package, then send your order. Approved prices are shown clearly before confirmation.",
    "home.games": "Available games", "home.packages": "Packages", "home.order": "Order now", "home.how": "How it works", "home.browse": "Browse games", "home.howTitle": "Complete your order in three simple steps", "home.step1": "Choose a package", "home.step2": "Enter your game details", "home.step3": "Send your order for review",
    "home.featured": "Featured games", "home.allGames": "All games", "home.packagesTitle": "Available packages", "home.allPackages": "View all packages", "home.why": "Why Amir Shop?", "home.faq": "Frequently asked questions", "home.cta": "Ready to top up?", "home.ctaBody": "Choose your game and package, then send your order for review.", "home.support": "Contact support", "home.step1Body": "Select a package to order now, or add several packages to your cart.", "home.step2Body": "Enter your player ID and the details required by the game.", "home.step3Body": "Send your order for review and payment confirmation.", "home.whyTitle": "Clear ordering, no surprises", "home.whyBody": "Prices and steps should be clear before confirmation. Every order is reviewed before processing.", "home.report": "Send a report", "home.hiddenCost": "Hidden fees", "home.faq1q": "Can I order more than one package?", "home.faq1a": "Yes. Add several packages to your cart and send them in one order.", "home.faq2q": "Do I need to create an account?", "home.faq2a": "No. Choose a package, enter your game details, and submit the order.", "home.faq3q": "Is the displayed price final?", "home.faq3a": "The approved price must be shown before confirmation. Do not pay if the price is unclear.", "home.faq4q": "What details are required?", "home.faq4a": "It depends on the game, such as your player ID or server number.", "home.faq5q": "When will my order be processed?", "home.faq5a": "After admin review, payment confirmation, and package availability.", "home.faq6q": "How can I pay?", "home.faq6a": "Approved payment methods appear after they are activated by the store admin.", "home.faqAsk": "Still need help? Contact support", "home.gameCount": "games available", "home.available": "Available", "home.packageCount": "approved packages", "home.currency": "Currency", "home.currencyName": "Mauritanian ouguiya", "home.howLink": "How to order", "home.emptyGames": "No games are ready yet", "home.emptyGamesBody": "Approved games will appear here once their packages are ready.", "home.emptyPackages": "Packages are being prepared", "home.emptyPackagesBody": "We are verifying package prices in ouguiya before opening orders.", "home.packagesNote": "Approved final prices will appear here before orders open.", "home.faqTitle": "Frequently asked questions", "home.chatStore": "Contact support", "home.supportNote": "Order note", "home.specProduct": "Package card", "home.specData": "Game details", "home.specMessage": "Order message", "home.selectedPackage": "Selected package", "home.gameName": "Game name", "home.enterId": "Enter player ID", "home.continue": "Continue", "home.reviewOrder": "Review order", "home.sendOrder": "Send order", "home.whyPrice": "Clear pricing", "home.whyPriceBody": "Do not make a payment until the final approved price is shown.", "home.whyNoAccount": "No account required", "home.whyNoAccountBody": "Start an order without creating a new account.", "home.whyReview": "Admin review", "home.whyReviewBody": "The admin checks availability and the order before processing.", "home.whyPrivacy": "Protect your data", "home.whyPrivacyBody": "Only provide the required game ID. Never share your password.",
    "footer.description": "Amir Shop — digital top-ups in Mauritania.", "footer.store": "Store", "footer.games": "All games", "footer.track": "Track order", "footer.reports": "Reports", "footer.help": "Help", "footer.rights": "All rights reserved", "footer.developed": "Developed by",
    "chat.title": "Amir Smart Assistant", "chat.welcome": "Hello! I'm Amir's assistant. I can help you find games, packages, and understand how to order.",
  },
};

const LocaleContext = createContext<LocaleContextValue>({ locale: "ar", setLocale: () => {}, t: (key) => DICTIONARY.ar[key] ?? key });

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");
  useEffect(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get("lang");
      if (requested === "ar" || requested === "en") { setLocaleState(requested); return; }
      const saved = window.localStorage.getItem("amir-shop-locale");
      if (saved === "ar" || saved === "en") setLocaleState(saved);
    } catch { /* storage may be unavailable */ }
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    try { window.localStorage.setItem("amir-shop-locale", locale); } catch { /* storage may be unavailable */ }
  }, [locale]);
  const setLocale = useCallback((next: Locale) => setLocaleState(next), []);
  const t = useCallback((key: string) => DICTIONARY[locale][key] ?? DICTIONARY.ar[key] ?? key, [locale]);
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() { return useContext(LocaleContext); }
