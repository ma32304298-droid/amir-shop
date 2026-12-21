/**
 * Amir Shop on-site assistant knowledge base.
 *
 * Built in-house after reviewing free GitHub chatbot widgets (2026-12-21):
 * the suitable MIT options either needed a separate server/model key or
 * duplicated this FAQ matching in a script tag. This matcher runs entirely
 * in the visitor's browser: no API key, no account, no customer data sent
 * anywhere. It only answers from the store facts below and hands off to a
 * human when it does not know.
 */
export type AssistantAnswer = {
  text: string;
  links: Array<{ href: string; label: string }>;
  handoff: boolean;
};

type Entry = {
  keywords: string[];
  text: string;
  links: Array<{ href: string; label: string }>;
};

const ENTRIES: Entry[] = [
  {
    keywords: ['شحن', 'اشحن', 'ببجي', 'فري فاير', 'لعبة', 'العاب', 'ألعاب', 'uc', 'جواهر', 'كوينز'],
    text: 'لشحن لعبة: افتح قسم شحن الألعاب، اختر لعبتك، وسجّل دخولك لعرض الباقات والأسعار بالأوقية. بعدها اختر الباقة وأدخل معرّف اللاعب (ID) بدقة، وادفع بإحدى وسائل الدفع المحلية وارفع إثبات التحويل. يُنفَّذ الطلب بعد التحقق من الدفع.',
    links: [{ href: '/games', label: 'فتح قسم الألعاب' }, { href: '/account', label: 'تسجيل الدخول' }],
  },
  {
    keywords: ['سعر', 'اسعار', 'أسعار', 'باقة', 'باقات', 'كم', 'ثمن'],
    text: 'الباقات والأسعار بالأوقية MRU تظهر للمسجلين فقط. سجّل دخولك أو أنشئ حساباً، ثم افتح قسم الألعاب أو التطبيقات واختر ما تريد لعرض باقاته وأسعاره.',
    links: [{ href: '/account', label: 'تسجيل الدخول / إنشاء حساب' }, { href: '/games', label: 'قسم الألعاب' }, { href: '/apps', label: 'قسم التطبيقات' }],
  },
  {
    keywords: ['دفع', 'ادفع', 'بنكيلي', 'مصرفي', 'سداد', 'بينانس', 'binance', 'bankily', 'تحويل', 'اثبات', 'إثبات'],
    text: 'الدفع يدوي بوسائل محلية: بنكيلي، مصرفي، السداد، أو Binance. عند إتمام الطلب تظهر لك وسيلة الدفع وحساب الاستقبال النشط، حوّل المبلغ ثم ارفع صورة إثبات التحويل. لا يُعتمد الطلب تلقائياً بمجرد رفع الإثبات؛ تتحقق الإدارة من وصول الدفع أولاً ثم تنفّذ الشحن.',
    links: [{ href: '/games', label: 'بدء طلب شحن' }, { href: '/support', label: 'الدعم' }],
  },
  {
    keywords: ['تتبع', 'طلب', 'طلبي', 'حالة', 'وصل', 'تأخر', 'تاخر', 'لم يصل'],
    text: 'لتتبع طلبك افتح صفحة تتبع طلب وأدخل رقمه، أو راجع صفحة طلباتي بعد تسجيل الدخول لعرض كل طلباتك وحالتها. إن تأخر التنفيذ بعد اعتماد الدفع تواصل مع الدعم برقم الطلب.',
    links: [{ href: '/track', label: 'تتبع طلب' }, { href: '/orders', label: 'طلباتي' }],
  },
  {
    keywords: ['تسجيل', 'حساب', 'دخول', 'انشاء', 'إنشاء', 'كلمة المرور', 'نسيت'],
    text: 'من صفحة الحساب تقدر تسجّل دخولك أو تنشئ حساباً جديداً بالاسم والبريد وكلمة المرور. التسجيل لازم لعرض الباقات والأسعار وإتمام الطلب وتتبعه.',
    links: [{ href: '/account', label: 'صفحة الحساب' }],
  },
  {
    keywords: ['محفظة', 'نقاط', 'رصيد'],
    text: 'محفظة النقاط جاهزة في النظام وستتوفر قريباً مع الشحن الآلي: ستشحن نقاطاً في محفظتك وتدفع بها شحن الألعاب. حتى تفعيلها، الدفع الحالي بوسائل الدفع المحلية عند كل طلب. رصيد محفظتك الحالية وسجل حركاتها في صفحة محفظتي بعد تسجيل الدخول.',
    links: [{ href: '/wallet', label: 'محفظتي' }],
  },
  {
    keywords: ['نتفليكس', 'شاهد', 'سبوتيفاي', 'اشتراك', 'تطبيق', 'تطبيقات', 'chatgpt', 'ذكاء'],
    text: 'اشتراكات التطبيقات والبث والذكاء الاصطناعي في قسم التطبيقات والاشتراكات. سجّل دخولك لعرض الباقات والأسعار بالأوقية واطلب بنفس خطوات الدفع المحلي ورفع الإثبات.',
    links: [{ href: '/apps', label: 'قسم التطبيقات والاشتراكات' }],
  },
  {
    keywords: ['عرض', 'عروض', 'خصم', 'تخفيض'],
    text: 'عروض المتجر المعتمدة تظهر في قسم العروض فور إطلاقها. إن لم تجد عرضاً نشطاً الآن فلا يوجد خصم معلن حالياً.',
    links: [{ href: '/offers', label: 'قسم العروض' }],
  },
  {
    keywords: ['دعم', 'مساعدة', 'مشكلة', 'خطأ', 'استرداد', 'استرجاع', 'انسان', 'إنسان', 'موظف', 'واتساب', 'تيليجرام'],
    text: 'أحوّلك للدعم البشري: افتح قسم الدعم واختر قناة التواصل المتاحة، واذكر رقم طلبك إن كانت المشكلة عن طلب. لا ترسل كلمة مرورك أو أي رمز تحقق لأي أحد.',
    links: [{ href: '/support', label: 'فتح قسم الدعم' }],
  },
  {
    keywords: ['آلي', 'الي', 'فوري', 'تلقائي', 'سرعة', 'متى'],
    text: 'الشحن الآلي الفوري ستتوفر قريباً. حالياً يُنفَّذ الطلب يدوياً بعد التحقق من وصول الدفع واعتماد إثبات التحويل، وتقدر تتابع حالته من صفحة تتبع طلب.',
    links: [{ href: '/track', label: 'تتبع طلب' }],
  },
];

const FALLBACK: AssistantAnswer = {
  text: 'ما عندي جواب مؤكد عن هذا من معلومات المتجر، وما أخترع إجابة. جرّب تسأل عن الشحن أو الدفع أو تتبع طلب، أو تواصل مع الدعم البشري وسيساعدك.',
  links: [{ href: '/support', label: 'الدعم البشري' }, { href: '/games', label: 'قسم الألعاب' }],
  handoff: true,
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export function answerAssistant(question: string): AssistantAnswer {
  const q = normalize(question);
  if (!q) return FALLBACK;
  let best: Entry | null = null;
  let bestScore = 0;
  for (const entry of ENTRIES) {
    let score = 0;
    for (const keyword of entry.keywords) {
      if (q.includes(normalize(keyword))) score += keyword.length;
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  if (!best || bestScore === 0) return FALLBACK;
  const handoff = best.links.some((link) => link.href === '/support')
    && /مشكلة|خطأ|استرداد|انسان|إنسان|موظف/.test(question);
  return { text: best.text, links: best.links, handoff };
}

export const ASSISTANT_QUICK_QUESTIONS = [
  'كيف أشحن لعبة؟',
  'كيف أدفع؟',
  'أين أتتبع طلبي؟',
  'ما هي محفظة النقاط؟',
  'عندي مشكلة في طلب',
] as const;
