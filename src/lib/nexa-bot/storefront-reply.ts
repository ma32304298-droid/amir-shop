export type AssistantLocale = "ar" | "en";
export type StorefrontGame = { slug: string; name: string };
export type SafeAssistantReply = { intent: string; score: number; answer: string };

const GAME_LABELS: Record<string, string> = {
  pubg: "PUBG Mobile", "pubg-mobile": "PUBG Mobile", "free-fire": "Free Fire",
  efootball: "eFootball", "fc-mobile": "FC Mobile",
};

export function detectAssistantLocale(text: string): AssistantLocale {
  return /[\u0600-\u06FF]/.test(text) ? "ar" : "en";
}

export function buildStorefrontAssistantReply(
  text: string,
  games: StorefrontGame[],
  hasApprovedPackages: boolean
): SafeAssistantReply {
  const locale = detectAssistantLocale(text);
  const value = text.toLowerCase().trim();
  const isGreeting = locale === "ar"
    ? /مرحبا|مرحباً|السلام عليكم|اهلا|أهلا|أهلًا|هلا/.test(value)
    : /^(hi|hello|hey|good morning|good evening)\b/.test(value);
  if (isGreeting) {
    return {
      intent: "assistant.greeting", score: 1,
      answer: locale === "ar"
        ? "أهلًا بك في أمير شوب! أنا مساعد أمير الذكي. أستطيع مساعدتك في معرفة الألعاب المتاحة، وطريقة الطلب، وتتبع الطلبات."
        : "Welcome to Amir Shop! I'm Amir's smart assistant. I can help with available games, ordering steps, and order tracking.",
    };
  }

  const isTracking = locale === "ar"
    ? /تتبع|وين طلبي|أين طلبي|حالة الطلب|رقم الطلب/.test(value)
    : /track|tracking|order status|where is my order|order reference/.test(value);
  if (isTracking) {
    return {
      intent: "assistant.track", score: 1,
      answer: locale === "ar"
        ? "لتتبع طلبك افتح صفحة «تتبع الطلب» وأدخل رقم الطلب الذي يبدأ بـ AMIR-. إذا لم يكن لديك رقم بعد، فلم يتم إنشاء طلب مكتمل."
        : "Open the Track Order page and enter your AMIR- reference. If you don't have a reference yet, no order has been submitted.",
    };
  }

  const isPayment = locale === "ar"
    ? /دفع|الدفع|بنكيلي|مصرفي|مسرفي|سداد|باينانس|بينانس/.test(value)
    : /payment|pay|bankily|masrivi|sedad|binance/.test(value);
  if (isPayment) {
    return {
      intent: "assistant.payment", score: 1,
      answer: locale === "ar"
        ? "وسائل الدفع لن تظهر إلا بعد اعتماد حسابات الاستلام وتفعيلها من إدارة أمير شوب. لا تحوّل أي مبلغ قبل ظهور تعليمات دفع واضحة داخل الطلب."
        : "Payment methods will appear only after Amir Shop activates verified receiving accounts. Do not transfer money before clear payment instructions are shown in your order.",
    };
  }

  const isOrderingHelp = locale === "ar"
    ? /كيف|طريقة|اطلب|الطلب|اشحن|أشحن|خطوات/.test(value)
    : /how|order|ordering|top.?up|purchase|buy/.test(value);
  const isCatalogQuestion = locale === "ar"
    ? /لعبة|ألعاب|متاح|باقات|باقة|سعر|أسعار|جواهر|شدات|كوينز|نقاط/.test(value)
    : /game|games|available|package|packages|price|prices|diamonds|uc|coins|points/.test(value);

  if (isCatalogQuestion || isOrderingHelp) {
    const names = games.map((game) => GAME_LABELS[game.slug] ?? game.name);
    const gameList = names.length ? names.join(locale === "ar" ? "، " : ", ") : (locale === "ar" ? "الألعاب المعتمدة" : "approved games");
    if (!hasApprovedPackages) {
      return {
        intent: "assistant.catalog_pending", score: 1,
        answer: locale === "ar"
          ? `الألعاب التي نجهزها في المتجر: ${gameList}. لكن الباقات والأسعار الموريتانية ما زالت قيد المراجعة؛ لذلك لا أستطيع إعطاء سعر أو إضافة باقة أو إنشاء طلب الآن. سأعرضها فور اعتمادها.`
          : `The store is preparing these games: ${gameList}. Mauritanian packages and prices are still being verified, so I can't quote a price, add a package, or create an order yet. Approved packages will appear here when ready.`,
      };
    }
    return {
      intent: "assistant.catalog", score: 1,
      answer: locale === "ar"
        ? `الألعاب المتاحة في الكتالوج: ${gameList}. راجع صفحة اللعبة للاطلاع على الباقات والأسعار المعتمدة قبل الطلب.`
        : `Games in the catalog: ${gameList}. Open a game page to review approved packages and prices before ordering.`,
    };
  }

  return {
    intent: "assistant.help", score: 1,
    answer: locale === "ar"
      ? "أنا مساعد أمير شوب. اسألني عن الألعاب المتاحة، أو الباقات والأسعار، أو طريقة الطلب، أو تتبع طلبك."
      : "I'm Amir Shop's assistant. Ask me about available games, packages and prices, how to order, or tracking an order.",
  };
}
