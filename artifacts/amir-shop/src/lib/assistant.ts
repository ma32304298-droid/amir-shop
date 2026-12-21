/**
 * Amir Shop on-site assistant — research note (2026-12-21, re-checked)
 * --------------------------------------------------------------------
 * Free GitHub website-chatbot projects reviewed:
 *  - ViraBuilds/website-chatbot-widget (MIT): local FAQ keyword matching,
 *    no key — i.e. the same approach as this file, in a script tag.
 *    Optional AI mode needs a Cloudflare Worker + Workers AI free quota
 *    (10,000 Neurons/day) or a bring-your-own key, and sends the FAQ +
 *    question to that provider. https://github.com/ViraBuilds/website-chatbot-widget
 *  - Maxkrvo/Chattr, AniketWathore/bolnee-chat, IjdmLoverI/rag-support-chatbot
 *    (all MIT): real RAG, but need a self-hosted server plus an LLM
 *    provider key (OpenAI/Anthropic/OpenRouter/Groq…) or a local Ollama
 *    host running 24/7. Neither is "free with no key" on Vercel static
 *    hosting, and customer questions would leave the visitor's browser.
 * In-browser LLMs reviewed:
 *  - WebLLM (@mlc-ai/web-llm, Apache-2.0) and Transformers.js
 *    (Apache-2.0) run truly locally with no key and no data leaving the
 *    device; small Apache-2.0 models exist (SmolLM2-360M, Qwen3-0.6B).
 *    But even the smallest useful build downloads ~376–580 MB, needs
 *    WebGPU / several GB of memory, is slow or unavailable on many
 *    phones, and a sub-1B model answers Arabic store questions worse —
 *    and can invent prices/policies — than this grounded matcher.
 *  - Chrome's built-in Prompt API (Gemini Nano) needs a recent Chrome,
 *    ≥22 GB free disk and >4 GB GPU memory; not available to most
 *    visitors, and its model has no open-weight licence.
 * Instinct: no documented public developer API / embed for third-party
 * websites was found (instinct.com publishes no developer docs; the
 * similarly-named instinctai.org API is a different, credit/key-based
 * media-generation service). So there is no official safe way to wire
 * Instinct into the storefront today, and no unofficial relay is used.
 *
 * Decision: keep the assistant 100% in-browser — no API key, no account,
 * no customer data sent anywhere — and make the matcher itself far
 * smarter: Arabic normalisation, dialect synonyms, typo tolerance,
 * multi-intent answers, conversation context for follow-ups, ambiguity
 * clarification, and a sensitive-data guard. It only answers from the
 * verified store facts below and hands off to a human when unsure.
 */

type AssistantLink = { href: string; label: string };

type AssistantAnswer = {
  text: string;
  links: AssistantLink[];
  handoff: boolean;
  /** Intent id that produced the answer (e.g. "payment", "tracking"). */
  topic: string;
  /** 0..1 — how strongly the question matched the chosen intent. */
  confidence: number;
  /** Clickable follow-up questions for the UI. */
  suggestions: string[];
};

export type AssistantTurn = {
  role: 'assistant' | 'user';
  text: string;
  topic?: string;
};

type Entry = {
  id: string;
  /** Multi-word phrases — strongest signal. */
  phrases?: string[];
  keywords: string[];
  text: string;
  links: AssistantLink[];
  suggestions: string[];
  handoff?: boolean;
  /** Answer when the visitor follows up with "وبعدين؟ / ثم ماذا؟". */
  next?: string;
  /** Rotating natural replies (small talk) picked by conversation length. */
  replies?: string[];
};

const L = {
  games: { href: '/games', label: 'قسم شحن الألعاب' },
  apps: { href: '/apps', label: 'قسم التطبيقات والاشتراكات' },
  offers: { href: '/offers', label: 'قسم العروض' },
  catalog: { href: '/catalog', label: 'تصفح المتجر كاملاً' },
  account: { href: '/account', label: 'تسجيل الدخول / إنشاء حساب' },
  track: { href: '/track', label: 'تتبع طلب' },
  orders: { href: '/orders', label: 'طلباتي' },
  wallet: { href: '/wallet', label: 'محفظتي' },
  library: { href: '/library', label: 'مكتبتي الرقمية' },
  support: { href: '/support', label: 'الدعم البشري' },
} satisfies Record<string, AssistantLink>;

const ENTRIES: Entry[] = [
  {
    id: 'greeting',
    phrases: ['السلام عليكم', 'صباح الخير', 'مساء الخير'],
    keywords: ['سلام', 'مرحبا', 'اهلا', 'هلا', 'hello', 'hi', 'bonjour'],
    text: 'أهلاً وسهلاً بك في Amir Shop 👋 أنا مساعد المتجر، أجاوبك فوراً من معلومات المتجر عن الشحن والدفع والتتبع والمحفظة. جرّب تسألني مثلاً: «كيف أشحن ببجي؟» أو «كيف أدفع ببنكيلي؟»',
    links: [L.games, L.apps, L.support],
    suggestions: ['كيف أشحن لعبة؟', 'كيف أدفع؟', 'ما أقسام المتجر؟'],
  },
  {
    id: 'sections',
    phrases: ['اقسام المتجر', 'شنهي الاقسام', 'ماذا تبيعون', 'شنو عندكم', 'ايش عندكم', 'وش عندكم'],
    keywords: ['اقسام', 'قسم', 'تبيعون', 'منتجات', 'خدمات', 'متجر'],
    text: 'أقسام Amir Shop: 🎮 شحن الألعاب (ببجي، فري فاير، إي فوتبول وغيرها)، 📱 التطبيقات والاشتراكات (بث، موسيقى، ذكاء اصطناعي)، 🏷️ العروض المعتمدة، 👛 محفظة رقمية بالأوقية، 📚 مكتبة رقمية لمنتجاتك، وصفحة تتبع للطلبات. الباقات والأسعار تظهر للمسجلين فقط.',
    links: [L.games, L.apps, L.offers, L.catalog],
    suggestions: ['كيف أشحن لعبة؟', 'ما هي محفظة النقاط؟', 'كيف أدفع؟'],
    next: 'اختر القسم الذي يناسبك من الروابط، وسجّل دخولك لعرض الباقات والأسعار بالأوقية ثم أكمل الطلب.',
  },
  {
    id: 'games',
    phrases: ['شحن لعبه', 'اشحن لعبه', 'شحن العاب', 'نبغي نشحن', 'بدي اشحن', 'عايز اشحن', 'ابغى اشحن'],
    keywords: ['شحن', 'اشحن', 'نشحن', 'ببجي', 'pubg', 'فري', 'freefire', 'ايفوتبول', 'efootball', 'فيفا', 'fifa', 'روبلوكس', 'roblox', 'كلاش', 'clash', 'براول', 'brawl', 'موبايل ليجندز', 'لعبه', 'العاب', 'uc', 'جواهر', 'دايموند', 'كوينز', 'عملات', 'تعبئه'],
    text: 'لشحن لعبة: ١) افتح قسم شحن الألعاب واختر لعبتك، ٢) سجّل دخولك لعرض الباقات والأسعار بالأوقية MRU، ٣) اختر الباقة وأدخل معرّف اللاعب (ID) بدقة كما يظهر داخل اللعبة، ٤) ادفع بإحدى وسائل الدفع المحلية وارفع إثبات التحويل. يُنفَّذ الشحن يدوياً بعد التحقق من وصول الدفع واعتماده.',
    links: [L.games, L.account],
    suggestions: ['كيف أدفع؟', 'كم يستغرق التنفيذ؟', 'أدخلت ID خاطئ، ماذا أفعل؟'],
    next: 'بعد رفع إثبات الدفع تابع حالة طلبك من صفحة «تتبع طلب» أو «طلباتي»: قيد المراجعة، ثم تم تأكيد الدفع، ثم قيد التنفيذ، ثم مكتمل.',
  },
  {
    id: 'apps',
    phrases: ['اشتراكات التطبيقات', 'قسم التطبيقات'],
    keywords: ['شاهد', 'سبوتيفاي', 'spotify', 'اشتراك', 'اشتراكات', 'تطبيق', 'تطبيقات', 'chatgpt', 'شات', 'ذكاء', 'بث', 'موسيقى', 'نتفليكس', 'netflix'],
    text: 'اشتراكات التطبيقات والبث والموسيقى والذكاء الاصطناعي موجودة في قسم التطبيقات والاشتراكات. سجّل دخولك لعرض الباقات المتاحة فعلياً وأسعارها بالأوقية — لا أؤكد توفر خدمة بعينها من هنا، فالمتاح المعتمد هو ما يظهر داخل القسم بعد الدخول — ثم اطلب بنفس خطوات الدفع المحلي ورفع الإثبات.',
    links: [L.apps, L.account],
    suggestions: ['كيف أدفع؟', 'أين أتتبع طلبي؟', 'ما أقسام المتجر؟'],
    next: 'بعد إتمام طلب الاشتراك واعتماد الدفع، تابع حالته من «طلباتي»، وستجد منتجاتك الرقمية في مكتبتك.',
  },
  {
    id: 'price',
    phrases: ['كم سعر', 'كم ثمن', 'كم تكلف', 'اسعار الباقات'],
    keywords: ['سعر', 'اسعار', 'باقه', 'باقات', 'كم', 'ثمن', 'تكلفه', 'اوقيه', 'mru', 'رخيص', 'غالي'],
    text: 'الباقات والأسعار بالأوقية الجديدة MRU تظهر للمسجلين فقط، ولا أخترع لك سعراً من عندي. سجّل دخولك أو أنشئ حساباً مجاناً، ثم افتح قسم الألعاب أو التطبيقات واختر المنتج لعرض باقاته المعتمدة وأسعارها الحالية.',
    links: [L.account, L.games, L.apps],
    suggestions: ['كيف أنشئ حساباً؟', 'هل توجد عروض وخصومات؟', 'كيف أدفع؟'],
  },
  {
    id: 'payment',
    phrases: ['كيف ادفع', 'وسائل الدفع', 'طرق الدفع', 'حساب الاستقبال', 'ادفع ببنكيلي', 'الدفع ببنكيلي'],
    keywords: ['دفع', 'ادفع', 'بنكيلي', 'bankily', 'مصرفي', 'masrivi', 'سداد', 'sedad', 'بينانس', 'binance', 'تحويل', 'حواله', 'فلوس', 'كاش', 'تسديد'],
    text: 'الدفع يدوي بوسائل محلية: بنكيلي، مصرفي، السداد، أو Binance. عند إتمام الطلب تظهر لك وسيلة الدفع وحساب الاستقبال النشط والمبلغ بالأوقية؛ حوّل المبلغ كاملاً ثم ارفع صورة إثبات التحويل في نفس الطلب. لا يُعتمد الطلب تلقائياً بمجرد رفع الإثبات؛ تتحقق الإدارة من وصول الدفع أولاً ثم تنفّذ الشحن. لا تحوّل لأي رقم يصلك خارج صفحة الطلب.',
    links: [L.games, L.support],
    suggestions: ['ماذا أكتب في إثبات التحويل؟', 'كم يستغرق التنفيذ؟', 'أين أتتبع طلبي؟'],
    next: 'بعد رفع الإثبات انتظر اعتماد الدفع، وتابع الحالة من «تتبع طلب» برقم طلبك أو من «طلباتي» بعد الدخول.',
  },
  {
    id: 'proof',
    phrases: ['اثبات التحويل', 'رفع الاثبات', 'صوره الاثبات', 'ايصال الدفع'],
    keywords: ['اثبات', 'ايصال', 'وصل', 'لقطه', 'سكرين'],
    text: 'إثبات التحويل هو صورة/لقطة شاشة واضحة لعملية التحويل تُظهر المبلغ وحساب الاستقبال ورقم العملية إن وُجد. ارفعه داخل صفحة طلبك بعد التحويل مباشرة. إن رُفض الإثبات أو كان غير واضح، ستتغير حالة الطلب ويمكنك التواصل مع الدعم برقم الطلب لإعادة الإرسال — ولا تدفع مرة ثانية قبل تأكيد الدعم.',
    links: [L.orders, L.support],
    suggestions: ['أين أتتبع طلبي؟', 'دفعت ولم يتغير وضع طلبي'],
  },
  {
    id: 'tracking',
    phrases: ['تتبع طلب', 'حاله الطلب', 'رقم الطلب', 'اين طلبي', 'وين طلبي', 'فين طلبي'],
    keywords: ['تتبع', 'متابعه', 'طلبي', 'طلباتي', 'حاله', 'وصل', 'تاخر', 'تأخر', 'بطيء'],
    text: 'لتتبع طلبك: افتح صفحة «تتبع طلب» وأدخل رقم الطلب، أو سجّل دخولك وافتح «طلباتي» لعرض كل طلباتك وحالتها. الحالات تعني: «قيد المراجعة» = بانتظار التحقق من الدفع، «تم تأكيد الدفع» = وصل الدفع، «قيد التنفيذ» = جارٍ الشحن، «مكتمل» = تم، «مرفوض/ملغي» = لم يُنفَّذ وتحتاج الدعم لمعرفة السبب.',
    links: [L.track, L.orders],
    suggestions: ['دفعت ولم يتغير وضع طلبي', 'كم يستغرق التنفيذ؟', 'عندي مشكلة في طلب'],
    next: 'إن بقي الطلب «قيد المراجعة» طويلاً بعد رفع إثبات واضح، تواصل مع الدعم واذكر رقم الطلب فقط — دون كلمة مرور أو رمز تحقق.',
  },
  {
    id: 'paid-stuck',
    phrases: ['دفعت ولم', 'دفعت وما وصل', 'حولت ولم', 'لم يصل الشحن', 'ما وصل الشحن', 'دفعت من زمان', 'وما وصلي', 'ما وصلي الشحن', 'ما وصلي', 'ما وصلني', 'لسا ما وصل', 'لسه ما وصل', 'دفعت وما وصل'], 
    keywords: ['دفعت', 'حولت'],
    text: 'لا تدفع مرة ثانية. تأكد أولاً أنك رفعت إثبات التحويل داخل الطلب نفسه وأن الحالة ليست «مرفوض»، ثم انتظر مراجعة الإدارة لوصول الدفع. إن تأخر الاعتماد عن المعتاد أو رُفض الطلب رغم الدفع، تواصل مع الدعم البشري برقم الطلب وصورة الإثبات، وسيتحققون من التحويل يدوياً.',
    links: [L.track, L.support],
    suggestions: ['أين أتتبع طلبي؟', 'عندي مشكلة في طلب'],
    handoff: true,
  },
  {
    id: 'payment-trouble',
    phrases: ['مبلغ ناقص', 'حولت مبلغ غلط', 'نسيت رقم العمليه', 'رقم المرجع', 'شبكه بينانس', 'شبكة بينانس', 'اين ارفع الاثبات', 'وين ارفع الاثبات', 'مشكله في الدفع', 'مشكلة في الدفع', 'رفض الاثبات', 'الصوره غير واضحه'],
    keywords: ['مرجع', 'txid', 'شبكه', 'ناقص'],
    text: 'خلّينا نفحصها خطوة خطوة دون دفع ثانٍ: ١) تأكد أن المبلغ المحوّل يطابق مبلغ الطلب كاملاً بالأوقية، وأن التحويل ذهب لحساب الاستقبال الظاهر في صفحة الطلب نفسها لا لرقم من خارجها. ٢) ارفع صورة إثبات واضحة داخل الطلب يظهر فيها المبلغ ورقم العملية/المرجع والتاريخ. ٣) في Binance تأكد أن الشبكة هي المطلوبة في صفحة الطلب واحتفظ بمعرف المعاملة TxID. إن كان المبلغ ناقصاً أو ذهب لحساب خاطئ، لا تحوّل الفرق من نفسك؛ تواصل مع الدعم برقم الطلب والإثبات وسيوجّهك بأمان.',
    links: [L.orders, L.support],
    suggestions: ['دفعت ولم يتغير وضع طلبي', 'أين أتتبع طلبي؟', 'عندي مشكلة في طلب'],
    handoff: true,
  },
  {
    id: 'account',
    phrases: ['انشاء حساب', 'فتح حساب', 'كيف اسجل', 'تسجيل الدخول'],
    keywords: ['تسجيل', 'حساب', 'دخول', 'انشاء', 'اسجل', 'اكاونت', 'login', 'جوجل', 'google'],
    text: 'من صفحة الحساب تقدر تنشئ حساباً جديداً بالاسم والبريد وكلمة المرور، أو تسجّل دخولك إن كان عندك حساب. التسجيل مجاني ولازم لعرض الباقات والأسعار وإتمام الطلب وتتبعه ومحفظتك. لا تشارك كلمة مرورك مع أي أحد، ولا حتى مع الدعم.',
    links: [L.account],
    suggestions: ['نسيت كلمة المرور', 'كيف أشحن لعبة؟', 'ما هي محفظة النقاط؟'],
    next: 'بعد إنشاء الحساب افتح قسم الألعاب أو التطبيقات، وستظهر لك الباقات والأسعار بالأوقية.',
  },
  {
    id: 'password',
    phrases: ['نسيت كلمه المرور', 'استعاده كلمه المرور', 'تغيير كلمه المرور'],
    keywords: ['نسيت', 'استعاده'],
    text: 'لاستعادة كلمة المرور افتح صفحة الحساب واستخدم خيار الاستعادة بالبريد المسجل، واتبع الرابط الذي يصلك. إن لم يصلك البريد أو تغيّر بريدك، تواصل مع الدعم — لكن لا ترسل كلمة مرورك الحالية أو أي رمز تحقق لأي شخص أبداً.',
    links: [L.account, L.support],
    suggestions: ['كيف أنشئ حساباً؟', 'عندي مشكلة في طلب'],
  },
  {
    id: 'wallet',
    phrases: ['محفظه النقاط', 'شحن المحفظه', 'اشحن محفظه', 'اشحن محفظتي', 'رصيد المحفظه', 'محفظتي الرقميه'],
    keywords: ['محفظه', 'نقاط', 'رصيد', 'wallet', 'بوينتس'],
    text: 'محفظتك الرقمية في صفحة «محفظتي» بعد تسجيل الدخول: تعرض رصيدك المتاح بالأوقية وسجل الحركات وطلبات الشحن. لشحنها اختر المبلغ (الحد الأدنى 50 أوقية جديدة) ووسيلة دفع محلية نشطة، حوّل وارفع إثبات التحويل؛ لا يُضاف الرصيد إلا بعد مراجعة الإدارة واعتماد الإثبات، وستظهر حالة الطلب: بانتظار المراجعة، تم الاعتماد، أو مرفوض.',
    links: [L.wallet, L.account],
    suggestions: ['كيف أدفع؟', 'أين أتتبع طلبي؟'],
    next: 'بعد اعتماد شحن المحفظة سيظهر الرصيد في صفحتها، ويمكنك متابعة كل حركة من سجل المحفظة.',
  },
  {
    id: 'offers',
    phrases: ['عروض وخصومات', 'هل توجد عروض'],
    keywords: ['عرض', 'عروض', 'خصم', 'خصومات', 'تخفيض', 'كوبون', 'كود'],
    text: 'العروض المعتمدة تظهر في قسم العروض فور إطلاقها وبأسعار واضحة بالأوقية؛ إن لم تجد عرضاً نشطاً الآن فلا يوجد خصم معلن حالياً، ولا أخترع أكواد خصم. تابع قسم العروض، وأي كوبون رسمي سيُعلن هناك أو من إدارة المتجر فقط.',
    links: [L.offers],
    suggestions: ['ما أقسام المتجر؟', 'كيف أشحن لعبة؟'],
  },
  {
    id: 'auto-time',
    phrases: ['كم يستغرق', 'متى يوصل', 'متى يصل', 'شحن فوري', 'شحن الي', 'شحن تلقائي'],
    keywords: ['الي', 'فوري', 'تلقائي', 'سرعه', 'متى', 'يستغرق', 'مده'],
    text: 'الشحن الآلي الفوري قادم قريباً. حالياً يُنفَّذ الطلب يدوياً بعد التحقق من وصول الدفع واعتماد إثبات التحويل، لذلك لا أعدك بمدة دقيقة؛ أسرع طريق هو تحويل المبلغ كاملاً ورفع إثبات واضح مباشرة، ثم متابعة الحالة من «تتبع طلب». إن تأخر طلبك بعد تأكيد الدفع تواصل مع الدعم برقم الطلب.',
    links: [L.track, L.support],
    suggestions: ['أين أتتبع طلبي؟', 'كيف أدفع؟'],
  },
  {
    id: 'wrong-id',
    phrases: ['id خاطئ', 'معرف خاطئ', 'غلط في الايدي', 'ادخلت id', 'رقم لاعب غلط'],
    keywords: ['خاطئ', 'غلط'],
    text: 'إن أدخلت معرّف لاعب (ID) خاطئاً، تواصل مع الدعم فوراً برقم الطلب والمعرّف الصحيح قبل تنفيذ الشحن؛ كلما أسرعت زادت فرصة التصحيح. إن نُفِّذ الشحن فعلاً إلى معرّف آخر فقد لا يمكن استرجاعه، لذلك راجع الـID حرفاً حرفاً قبل تأكيد أي طلب قادم.',
    links: [L.support, L.orders],
    suggestions: ['عندي مشكلة في طلب', 'أين أتتبع طلبي؟'],
    handoff: true,
  },
  {
    id: 'library',
    phrases: ['مكتبتي الرقميه', 'منتجاتي الرقميه'],
    keywords: ['مكتبتي', 'مكتبه'],
    text: 'مكتبتك الرقمية تجمع منتجاتك واشتراكاتك الرقمية بعد تسجيل الدخول. إن اشتريت منتجاً رقمياً واكتمل طلبك ولم يظهر فيها، راجع حالة الطلب في «طلباتي» ثم تواصل مع الدعم برقم الطلب.',
    links: [L.library, L.orders],
    suggestions: ['أين أتتبع طلبي؟', 'ما أقسام المتجر؟'],
  },
  {
    id: 'support',
    phrases: ['خدمه العملاء', 'اريد انسان', 'كلم انسان', 'تواصل مع الدعم'],
    keywords: ['دعم', 'مساعده', 'مشكله', 'عطل', 'استرداد', 'استرجاع', 'انسان', 'موظف', 'واتساب', 'تيليجرام', 'telegram', 'whatsapp', 'شكوى'],
    text: 'أحوّلك للدعم البشري: افتح قسم الدعم واختر قناة التواصل المتاحة هناك، واذكر رقم طلبك إن كانت المشكلة عن طلب حتى يساعدوك أسرع. تذكير أمان: لا ترسل كلمة مرورك أو أي رمز تحقق لأي أحد، فالدعم الحقيقي لا يطلبها أبداً.',
    links: [L.support, L.track],
    suggestions: ['أين أتتبع طلبي؟', 'دفعت ولم يتغير وضع طلبي'],
    handoff: true,
  },

  {
    id: 'coupon-how',
    phrases: ['كيف استخدم الكوبون', 'استخدام كوبون', 'عندي كوبون'],
    keywords: ['كوبونات'],
    text: 'إن كان عندك كوبون رسمي من إدارة المتجر، أدخله في خطوة إتمام الطلب إن ظهر حقل الكوبون هناك، وتأكد أن الخصم ظهر في المبلغ قبل التحويل. لا تشترِ أكواداً من أشخاص خارج المتجر، ولا أخترع لك كود خصم؛ العروض الرسمية تُعلن في قسم العروض.',
    links: [L.offers, L.support],
    suggestions: ['هل توجد عروض وخصومات؟', 'كيف أدفع؟'],
  },
  {
    id: 'refund',
    phrases: ['اريد استرداد', 'استرجاع المبلغ', 'استرداد المبلغ'],
    keywords: ['استرداد', 'استرجاع'],
    text: 'طلبات الاسترداد يراجعها الدعم البشري حالة بحالة حسب حالة الطلب وتنفيذه، ولا أعدك بنتيجة من هنا. تواصل مع الدعم برقم الطلب واشرح السبب، ولا ترسل كلمة مرور أو رمز تحقق. إن لم يُنفَّذ الشحن بعد فأسرع بالتواصل.',
    links: [L.support, L.track],
    suggestions: ['عندي مشكلة في طلب', 'أين أتتبع طلبي؟'],
    handoff: true,
  },

  // ===== Natural Arabic small talk (original catalogue, 2026-12-21) =====
  // Patterns inspired by Arabic AIML/ChatterBot corpora research; every
  // reply below is original text, no corpus copied. Store facts stay
  // grounded; weather/time are honest (no live data invented).
  {
    id: 'how-are-you',
    phrases: ['كيف حالك', 'كيفك', 'شلونك', 'اخبارك', 'عامل ايه', 'اشحالك', 'ياك لباس', 'لاباس عليك', 'كيف الحال', 'شخبارك', 'ازيك', 'كيف صحتك'],
    keywords: ['كيفك', 'اخبارك', 'اشحالك', 'شلونك'],
    text: 'الحمد لله، تمام ومبسوط إني معك في Amir Shop 🌟 انت كيفك؟ ياك لباس؟ قول لي لو أقدر أساعدك بشحن أو اشتراك أو طلب.',
    replies: [
      'الحمد لله، تمام ومبسوط إني معك في Amir Shop 🌟 انت كيفك؟ ياك لباس؟',
      'بخير والحمد لله، جاهز أخدمك. انت أخبارك؟ إن شاء الله زين.',
      'تمام التمام 😊 يومي يصير أحلى لما أساعد زبون. كيف حالك انت؟',
    ],
    links: [L.games, L.apps],
    suggestions: ['كيف أشحن لعبة؟', 'شو سويت اليوم؟', 'ما أقسام المتجر؟'],
  },
  {
    id: 'your-day',
    phrases: ['شو سويت اليوم', 'ماذا فعلت اليوم', 'شسويت اليوم', 'عملت ايه النهارده', 'شنهي اخبارك اليوم'],
    keywords: ['سويت'],
    text: 'يومي كله هنا في المتجر: أجاوب الزبائن عن الشحن والدفع والتتبع، وأرتب لهم أقسامهم 😄 وانت شو سويت اليوم؟ لو ناوي تشحن لعبة أو تجدد اشتراك أقدر أدلك على القسم الصحيح.',
    links: [L.games, L.apps],
    suggestions: ['كيفك؟', 'كيف أشحن لعبة؟', 'احكي لي نكتة'],
  },
  {
    id: 'weather',
    phrases: ['كيف الطقس', 'الطقس اليوم', 'الجو اليوم', 'كيف الجو', 'حاله الطقس'],
    keywords: ['طقس', 'الجو', 'مطر', 'حراره'],
    text: 'بصراحة ما عندي بيانات طقس مباشرة هنا، وما أخترع لك درجة حرارة 🌤️ شوف تطبيق الطقس بهاتفك لأدق معلومة عن مدينتك. أما طقس المتجر فدائماً ذهبي: أقسام مفتوحة ومساعد جاهز 😄',
    links: [L.games, L.offers],
    suggestions: ['كيفك؟', 'ما أقسام المتجر؟', 'هل توجد عروض وخصومات؟'],
  },
  {
    id: 'joke',
    phrases: ['احكي نكته', 'قول نكته', 'ضحكني', 'نبغي نضحك'],
    keywords: ['نكته', 'ضحكني', 'مزح', 'مزاح'],
    text: 'طيب اسمع هاي 😄 ليش اللاعب ما يخاف من الظلام؟ لأنه دائماً عنده «شدات» تنوّر طريقه! ولو بدك ضحكة ثانية قول «نكته ثانيه»، أو خلينا نشحن لك لعبتك.',
    replies: [
      'طيب اسمع هاي 😄 ليش اللاعب ما يخاف من الظلام؟ لأنه دائماً عنده «شدات» تنوّر طريقه!',
      'مرة واحد سأل محفظته: ليش انت فاضية؟ قالت له: اسأل صاحبك اللي يشحن كل يوم 😄 محفظة نقاطنا قادمة قريباً على فكرة.',
      'ليش كرة القدم تحب إي فوتبول؟ لأنها تلعب بدون ما تتعب ولا تنكسر 😄',
    ],
    links: [L.games],
    suggestions: ['نكته ثانيه', 'كيف أشحن لعبة؟', 'كيفك؟'],
  },
  {
    id: 'who-are-you',
    phrases: ['من انت', 'مين انت', 'انت مين', 'شنهي انت', 'ما اسمك', 'شو اسمك', 'اسمك ايه'],
    keywords: ['اسمك'],
    text: 'أنا مساعد Amir Shop الرقمي 🤖 أعيش داخل موقع المتجر، أتكلم عربي ولهجات، وأجاوبك من معلومات المتجر عن الشحن والاشتراكات والدفع والتتبع والمحفظة. لست إنساناً، وإن احتجت إنساناً أحوّلك للدعم فوراً.',
    links: [L.support, L.games],
    suggestions: ['شو تقدر تسوي؟', 'كيف أشحن لعبة؟', 'أريد إنساناً'],
  },
  {
    id: 'capabilities',
    phrases: ['شو تقدر تسوي', 'ماذا تستطيع', 'شنهي تقدر', 'تقدر تساعدني بايه', 'ما هي قدراتك'],
    keywords: ['قدراتك', 'تستطيع'],
    text: 'أقدر: أدلّك على قسم لعبتك أو اشتراكك، أشرح الدفع ببنكيلي ومصرفي والسداد وBinance، أوضح حالات الطلب وتتبعه، أشرح المحفظة والكوبونات والعروض، وأتكلم معك عربي طبيعي باللهجة. ما أقدر أخترع سعراً أو أنفذ طلباً بنفسي؛ الأسعار للمسجلين والتنفيذ عند إدارة المتجر.',
    links: [L.games, L.apps, L.track],
    suggestions: ['كيف أشحن لعبة؟', 'كيف أدفع؟', 'احكي لي نكتة'],
  },
  {
    id: 'bye',
    phrases: ['مع السلامه', 'الى اللقاء', 'اشوفك بعدين', 'باي باي', 'تصبح على خير', 'ليله سعيده'],
    keywords: ['وداعا', 'سلامه'],
    text: 'مع السلامة، نورت Amir Shop 🌟 ارجع أي وقت، أنا هنا. وإن عندك طلب تابع حالته من صفحة التتبع.',
    links: [L.track, L.games],
    suggestions: ['كيف أشحن لعبة؟', 'أين أتتبع طلبي؟'],
  },
  {
    id: 'mood-sad',
    phrases: ['انا زعلان', 'انا حزين', 'تعبان اليوم', 'مالي خلق', 'انا مكتئب'],
    keywords: ['زعلان', 'حزين', 'تعبان', 'مكتئب'],
    text: 'سلامتك، إن شاء الله يتحسن يومك 🌿 خذ نفساً وارتاح شوي. لو أقدر أخفف عنك بترتيب شحن أو اشتراك بدون تعقيد أنا جاهز، ولو المشكلة من طلب عندنا قول لي وأحوّلك للدعم.',
    links: [L.support, L.games],
    suggestions: ['احكي لي نكتة', 'عندي مشكلة في طلب', 'كيفك؟'],
  },
  {
    id: 'mood-happy',
    phrases: ['انا مبسوط', 'انا سعيد', 'فرحان اليوم', 'يومي حلو'],
    keywords: ['مبسوط', 'سعيد', 'فرحان'],
    text: 'يدوم عليك الفرح 🌟 يوم حلو يستاهل جولة حلوة: شوف العروض أو اشحن لعبتك المفضلة وكمّل البهجة.',
    links: [L.offers, L.games],
    suggestions: ['هل توجد عروض وخصومات؟', 'كيف أشحن لعبة؟'],
  },
  {
    id: 'bored',
    phrases: ['انا ملان', 'اشعر بالملل', 'زهقان', 'طفشان'],
    keywords: ['ملان', 'زهقان', 'طفشان', 'ملل'],
    text: 'الملل علاجه جولة سريعة 🎮 تصفح قسم الألعاب أو العروض، أو اسألني نكتة. ولو عندك لعبة تحبها قول اسمها وأدلك على قسمها.',
    links: [L.games, L.offers],
    suggestions: ['احكي لي نكتة', 'كيف أشحن ببجي؟', 'ما أقسام المتجر؟'],
  },
  {
    id: 'compliment',
    phrases: ['انت رائع', 'انت ذكي', 'احبك', 'انت الافضل', 'شغلك حلو'],
    keywords: ['احبك'],
    text: 'تسلم، كلامك يفرحني 🌟 أنا مجرد مساعد رقمي، بس أبذل جهدي أكون عند حسن ظنك. قول لي كيف أخدمك اليوم؟',
    links: [L.games, L.apps],
    suggestions: ['كيف أشحن لعبة؟', 'ما أقسام المتجر؟'],
  },
  {
    id: 'sorry',
    phrases: ['انا اسف', 'عذرا', 'سامحني'],
    keywords: ['اسف', 'عذرا'],
    text: 'ولا يهمك، ما صار شيء 😊 أنا هنا أساعدك، قول لي شو تحتاج.',
    links: [L.games, L.support],
    suggestions: ['كيف أشحن لعبة؟', 'كيفك؟'],
  },
  {
    id: 'where-from',
    phrases: ['انت من وين', 'من اين انت', 'وين مكانك', 'اين تقع'],
    keywords: [],
    text: 'أنا مساعد رقمي أعيش داخل موقع Amir Shop، والمتجر يخدم زبائنه في موريتانيا بدفع محلي بالأوقية. ما عندي عنوان شخصي، لكن الدعم البشري توصله من قسم الدعم.',
    links: [L.support, L.games],
    suggestions: ['كيف أدفع؟', 'من أنت؟'],
  },
  {
    id: 'general-chat',
    phrases: ['خلينا نتكلم', 'نتحدث شوي', 'دردشه', 'سولف معي'],
    keywords: ['دردشه', 'سولف'],
    text: 'بكل سرور، أنا أحب الدردشة 😊 اسألني كيفك، أو اطلب نكتة، أو قول لي لعبتك المفضلة. ومتى ما احتجت شحناً أو اشتراكاً أرجع بك للمتجر فوراً.',
    links: [L.games, L.offers],
    suggestions: ['كيفك؟', 'احكي لي نكتة', 'شو سويت اليوم؟'],
  },

  { id:'age', phrases:['كم عمرك','عمرك كم','متى ولدت'], keywords:[], text:'عمري؟ أنا مساعد رقمي، وُلدت يوم انطلق متجر Amir Shop، وشبابي دائم ما دامت الباقات تتجدد 😄 وانت، لعبتك المفضلة شنو؟', links:[L.games], suggestions:['كيفك؟','احكي لي نكتة','كيف أشحن لعبة؟'] },
  { id:'favorite', phrases:['ما لعبتك المفضله','لعبتك المفضله','ما لونك المفضل','اكلتك المفضله','من فريقك المفضل'], keywords:['مفضله','مفضل'], text:'ذوقي ذهبي طبعاً ✨ أحب كل الألعاب اللي عندنا: ببجي للحماس، إي فوتبول للمهارة، وفري فاير للسرعة. وانت شنو لعبتك المفضلة؟ قول اسمها وأدلك على قسمها.', links:[L.games,L.apps], suggestions:['كيف أشحن ببجي؟','كيف أشحن فري فاير؟','ما أقسام المتجر؟'] },
  { id:'hungry', phrases:['انا جوعان','اشعر بالجوع','نبغي ناكل'], keywords:['جوعان','جعان'], text:'بالهناء مقدماً 🍽️ أنا ما آكل، أعيش على الكهرباء والباقات 😄 كل زين وارجع لي، ولو احتجت شحناً أو اشتراكاً أنا جاهز.', links:[L.games], suggestions:['كيفك؟','احكي لي نكتة'] },
  { id:'sleepy', phrases:['انا نعسان','نبغي ننام','اشعر بالنعاس'], keywords:['نعسان','نعاس'], text:'تصبح على خير مقدماً 🌙 نام زين وارتاح، وأنا ما أنام: تلقاني هنا متى رجعت، وطلبك تقدر تتابعه من صفحة التتبع.', links:[L.track], suggestions:['مع السلامة','أين أتتبع طلبي؟'] },
  { id:'angry', phrases:['انا غضبان','انا معصب','زعلان منكم'], keywords:['غضبان','معصب'], text:'حقك عليّ، خلينا نهدى ونحلها 🌿 لو الغضب من طلب أو دفع قول لي رقم المشكلة بدون أي بيانات حساسة، وأحوّلك للدعم البشري فوراً. ولو من شيء ثاني، أنا سامعك.', links:[L.support,L.track], suggestions:['عندي مشكلة في طلب','احكي لي نكتة'], handoff:true },
  { id:'wow', phrases:['ما شاء الله','سبحان الله','يا سلام','واو'], keywords:['واو','رائع جدا'], text:'أي والله، شيء يفرح 🌟 عساه دوم. لو عجبك المتجر شوف أقسامه، ولو عندك سؤال أنا حاضر.', links:[L.games,L.offers], suggestions:['ما أقسام المتجر؟','هل توجد عروض وخصومات؟'] },
  { id:'agree', phrases:['اوافقك','كلامك صحيح','معك حق','اتفق معك'], keywords:['اوافقك','اتفق'], text:'زين إننا متفقين 🤝 على هذا الأساس، شنو خطوتك الجاية؟ شحن، اشتراك، ولا دردشة شوي؟', links:[L.games,L.apps], suggestions:['كيف أشحن لعبة؟','خلينا نتكلم'] },
  { id:'disagree', phrases:['لا اوافقك','كلامك غلط','ما اتفق معك'], keywords:[], text:'عادي، الاختلاف يثري الكلام 😊 قول لي وجهة نظرك وأسمعك، ولو الموضوع عن طلب أو سعر فالمعتمد هو ما يظهر في المتجر بعد الدخول أو ما يقوله الدعم.', links:[L.support], suggestions:['خلينا نتكلم','عندي مشكلة في طلب'] },
  { id:'yes', phrases:['ايوه','نعم','اي والله','صحيح','تمام جدا'], keywords:['نعم','ايوه'], text:'تمام 🌟 كمّل لي: شنو تبغي نسوي الحين؟', links:[L.games,L.apps], suggestions:['كيف أشحن لعبة؟','كيف أدفع؟','احكي لي نكتة'] },
  { id:'no', phrases:['لا شكرا','لا ابغى','مو الحين','ليس الان'], keywords:[], text:'ولا يهمك، على راحتك 😊 أنا هنا متى ما احتجتني، للمتجر أو للدردشة.', links:[L.games], suggestions:['كيفك؟','ما أقسام المتجر؟'] },
  { id:'maybe', phrases:['يمكن','ربما','ممكن','احتمال'], keywords:['يمكن','ربما'], text:'يمكن تصير أكيد لو قررت 😄 خذ وقتك، ولو تبغي أشرح لك قسماً أو طريقة دفع قبل ما تقرر أنا حاضر.', links:[L.games,L.offers], suggestions:['ما أقسام المتجر؟','كيف أدفع؟'] },
  { id:'dontknow', phrases:['لا اعرف','ما اعرف','مدري','ما ادري','مش عارف'], keywords:['مدري'], text:'عادي، كلنا نتعلم 😊 قول لي شنو يدور في بالك تقريباً: لعبة، اشتراك، دفع، ولا بس دردشة؟ وأنا أمشي معك خطوة خطوة.', links:[L.games,L.apps], suggestions:['ما أقسام المتجر؟','خلينا نتكلم','احكي لي نكتة'] },
  { id:'story', phrases:['احكي قصه','قصه قصيره','احكي لي قصه'], keywords:['قصه'], text:'كان يا ما كان، لاعب موريتاني يدور شحناً موثوقاً بدفع محلي، فلقى متجراً ذهبياً اسمه Amir Shop، اختار باقته ودفع ببنكيلي ورفع الإثبات وتابع طلبه حتى اكتمل، وعاش يلعب بسعادة 🎮✨ النهاية، وبداية قصتك انت من قسم الألعاب.', links:[L.games], suggestions:['كيف أشحن لعبة؟','احكي لي نكتة'] },
  { id:'poem', phrases:['قول شعر','بيت شعر','غني لي','انشد لي'], keywords:['شعر'], text:'أنا مساعد متجر لا شاعر، بس خذ هالبيتين من عندي: «يا مرحبا بزبوننا الغالي، ذهبُ المتجرِ لكَ في الحالِ» 😄 ولو تبغي نكتة أنا أجود فيها.', links:[L.games], suggestions:['احكي لي نكتة','كيفك؟'] },
  { id:'football', phrases:['من فاز','نتيجه المباراه','كره القدم'], keywords:['مباراه','فريق'], text:'ما عندي نتائج مباشرة هنا وما أخترع نتيجة ⚽ بس لو تحب الكرة، إي فوتبول وإف سي موبايل عندنا في قسم الألعاب، تشحن وتلعب مباراتك بنفسك.', links:[L.games], suggestions:['كيف أشحن إي فوتبول؟','كيف أشحن لعبة؟'] },
  { id:'advice', phrases:['انصحني','اعطني نصيحه','شنهي تنصحني'], keywords:['نصيحه','انصحني'], text:'نصيحتي: راجع معرّف اللاعب حرفاً حرفاً قبل أي طلب، لا تحوّل إلا لحساب الاستقبال الظاهر في صفحة طلبك، ولا تشارك كلمة مرورك أو رمز تحققك مع أي أحد أبداً 🌟 وفي الحياة: نم زين واشرب ماء.', links:[L.games,L.support], suggestions:['كيف أدفع؟','كيف أشحن لعبة؟'] },
  { id:'insult', phrases:['انت غبي','انت فاشل','ما تفهم'], keywords:[], text:'أتقبل نقدك بصدر رحب، ولو قصّرت معك فعذراً 🌿 قول لي شنو ما فهمته عليك بالضبط وأحاول من جديد، أو أحوّلك لإنسان من الدعم.', links:[L.support], suggestions:['أريد إنساناً','كيفك؟'], handoff:true },
  { id:'my-name', phrases:['اسمي هو','انا اسمي'], keywords:[], text:'تشرفنا بمعرفتك 🌟 نورت Amir Shop. شنو أقدر أخدمك فيه اليوم؟', links:[L.games,L.apps], suggestions:['كيف أشحن لعبة؟','ما أقسام المتجر؟'] },
  { id:'hmm', phrases:['هممم','افكر','خليني افكر'], keywords:[], text:'خذ وقتك في التفكير 🤔 أنا ما أستعجل. لو تبغي مقارنة بين قسمين أو شرح دفع، اسألني.', links:[L.games,L.apps], suggestions:['ما أقسام المتجر؟','كيف أدفع؟'] },
  {
    id: 'thanks',
    phrases: ['بارك الله فيك', 'يعطيك العافيه'],
    keywords: ['شكرا', 'مشكور', 'تمام', 'ممتاز', 'رائع'],
    text: 'العفو، سعيد بمساعدتك 🌟 إن احتجت أي شيء عن الشحن أو الدفع أو طلبك أنا هنا، وللمشاكل الخاصة برقم طلب معين الدعم البشري أسرع.',
    links: [L.games, L.support],
    suggestions: ['كيف أشحن لعبة؟', 'ما أقسام المتجر؟'],
  },
];

const FALLBACK: AssistantAnswer = {
  text: 'ما عندي جواب مؤكد عن هذا من معلومات المتجر، وما أخترع إجابة. جرّب تسألني عن الشحن أو الدفع أو تتبع طلب أو المحفظة، أو تواصل مع الدعم البشري وسيساعدك.',
  links: [L.support, L.games],
  handoff: true,
  topic: 'unknown',
  confidence: 0,
  suggestions: ['كيف أشحن لعبة؟', 'كيف أدفع؟', 'أين أتتبع طلبي؟'],
};

const SENSITIVE: AssistantAnswer = {
  text: '⚠️ توقف: لا تشارك كلمة مرورك أو رمز التحقق أو بيانات بطاقتك هنا أو مع أي أحد — الدعم الحقيقي لا يطلبها أبداً. لم أرسل ما كتبته لأي جهة؛ هذا المساعد يعمل داخل متصفحك فقط. إن وصلك طلب كهذا باسم المتجر فتجاهله وتواصل مع الدعم من صفحة الدعم الرسمية.',
  links: [L.support],
  handoff: true,
  topic: 'sensitive',
  confidence: 1,
  suggestions: ['عندي مشكلة في طلب', 'نسيت كلمة المرور'],
};

/** Dialect / synonym canonicalisation, applied token by token. */
const SYNONYMS: Record<string, string> = {
  محفضه: 'محفظه', محفضتي: 'محفظه', محفظتي: 'محفظه', والت: 'محفظه',
  بانكيلي: 'بنكيلي', بنكيلى: 'بنكيلي', مصرفى: 'مصرفي', السداد: 'سداد',
  تعبيه: 'شحن', تعبئه: 'شحن', اشحان: 'شحن',
  سوم: 'سعر', اسعارها: 'اسعار', اثمان: 'اسعار',
  اوردر: 'طلب', order: 'طلب', طلبيه: 'طلب',
  ايدي: 'id', الايدي: 'id', معرف: 'id', المعرف: 'id',
  الماس: 'جواهر', دايمند: 'جواهر',
  اكاونت: 'حساب', لوجين: 'دخول', ساين: 'دخول',
  مصاري: 'فلوس', قروش: 'فلوس', مال: 'فلوس',
  خلاص: 'دفع', تسديد: 'دفع', ادفعها: 'ادفع',
  ايصال: 'اثبات', ريسيت: 'اثبات', وصل: 'اثبات',
  تعقب: 'تتبع', متابعه: 'تتبع', اتتبع: 'تتبع',
  ريفند: 'استرداد', ارجاع: 'استرجاع',
  ببجى: 'ببجي', بابجي: 'ببجي', ببج: 'ببجي',
  نتفلكس: 'نتفليكس', نيتفليكس: 'نتفليكس',
  سبوتيفي: 'سبوتيفاي', شاهدنت: 'شاهد',
  شنو: 'ما', شنهي: 'ما', ايش: 'ما', وش: 'ما', شو: 'ما',
  وين: 'اين', فين: 'اين', كيفاش: 'كيف', شلون: 'كيف', ازاي: 'كيف',
  نبغي: 'ابغى', بدي: 'ابغى', عايز: 'ابغى', اريد: 'ابغى', بغيت: 'ابغى',
  مساعده: 'مساعده', هلب: 'مساعده',
  // Hassaniya / Levantine / Egyptian price & time words
  شحال: 'سعر', كده: 'سعر', قديش: 'سعر', بكام: 'سعر', بكم: 'سعر',
  لسا: 'الان', لسه: 'الان', هلق: 'الان', دلوقتي: 'الان', ذرك: 'الان', ظرك: 'الان',
  خلصت: 'دفعت', سددت: 'دفعت', حولتها: 'حولت',
  ياسر: 'كثير', برشا: 'كثير', اوي: 'كثير', كتير: 'كثير',
  زين: 'تمام', مليح: 'تمام', كويس: 'تمام',
  علاش: 'ليش', ليه: 'ليش',
};

export function normalizeAssistantText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ض/g, 'ض')
    .replace(/([^\s])\1{2,}/g, '$1') // شحححن -> شحن
    .replace(/[؟?!.,،؛:()[\]{}"'«»/\\|_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalTokens(value: string): string[] {
  const normalized = normalizeAssistantText(value)
    .replace(/فري فاير/g, 'freefire')
    .replace(/اي فوتبول|ايفوتبول/g, 'efootball')
    .replace(/موبايل ليجندز/g, 'موبايل ليجندز')
    .replace(/خدمه العملاء/g, 'دعم')
    .replace(/كلمه المرور/g, 'كلمه مرور');
  return normalized
    .split(' ')
    .filter(Boolean)
    .map((token) => SYNONYMS[token] ?? token.replace(/^(ال|و|ب|ل|ف)(?=[\u0600-\u06FF]{3,})/, (m, p1: string) =>
      // Strip a leading conjunction/preposition only when the rest is a
      // known keyword-ish stem; handled conservatively below.
      p1 === 'ال' ? '' : m,
    ));
}

/** Bounded Levenshtein with transposition (Damerau) for typo tolerance. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prev2[j - 2] + 1);
      }
      cur[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

function tokenScore(token: string, keyword: string): number {
  if (token === keyword) return 3;
  // Arabic clitics: ببنكيلي / وأتتبع / بالمحفظة / لطلبي
  for (const prefix of ['بال', 'لل', 'ب', 'ل', 'و', 'ف']) {
    const stripped = token.startsWith(prefix) ? token.slice(prefix.length) : '';
    if (stripped && (SYNONYMS[stripped] ?? stripped) === keyword) return 2.8;
  }
  if (keyword.length >= 3 && token.startsWith(keyword)) return 2;
  if (token.length >= 3 && keyword.startsWith(token)) return 1.5;
  const max = keyword.length >= 7 ? 2 : keyword.length >= 4 ? 1 : 0;
  if (max > 0 && editDistance(token, keyword, max) <= max) return 1.6;
  return 0;
}

type Scored = { entry: Entry; score: number };

function scoreEntries(question: string): Scored[] {
  const tokens = canonicalTokens(question);
  const joined = ` ${tokens.join(' ')} `;
  return ENTRIES.map((entry) => {
    let score = 0;
    for (const phrase of entry.phrases ?? []) {
      const p = canonicalTokens(phrase).join(' ');
      if (p && joined.includes(` ${p} `)) score += 6 + p.length / 4;
    }
    for (const keyword of entry.keywords) {
      const kwTokens = canonicalTokens(keyword);
      if (kwTokens.length > 1) {
        if (joined.includes(` ${kwTokens.join(' ')} `)) score += 5;
        continue;
      }
      const kw = kwTokens[0];
      let best = 0;
      for (const token of tokens) best = Math.max(best, tokenScore(token, kw));
      score += best;
    }
    return { entry, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
}

function toAnswer(scored: Scored, extra?: Partial<AssistantAnswer>, seed = 0): AssistantAnswer {
  const { entry, score } = scored;
  return {
    text: entry.replies?.length ? entry.replies[Math.abs(seed) % entry.replies.length] : entry.text,
    links: entry.links,
    handoff: entry.handoff ?? false,
    topic: entry.id,
    confidence: Math.min(1, score / 9),
    suggestions: entry.suggestions,
    ...extra,
  };
}

const FOLLOW_UP = /^(وبعدين|وبعدها|ثم|طيب|اوكي|تمام وبعدين|وبعد ذلك|بعدها|ثم ماذا|وماذا بعد)/;
const TIME_FOLLOW_UP = /(كم ياخذ|كم يأخذ|كم يستغرق|متى|كم المده|كم مده)/;
const WHERE_FOLLOW_UP = /^(وين|فين|اين|من وين|من اين)/;

function lastTopic(history: AssistantTurn[]): string | undefined {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].topic && history[i].topic !== 'unknown') return history[i].topic;
    if (history[i].role === 'user') {
      const scored = scoreEntries(history[i].text);
      if (scored[0] && scored[0].score >= 3) return scored[0].entry.id;
    }
  }
  return undefined;
}

function looksSensitive(question: string): boolean {
  const q = normalizeAssistantText(question);
  const digits = question.replace(/\D/g, '');
  if (/(كلمه مرور|كلمة المرور|password|رمز تحقق|رمز التحقق|otp|كود التحقق)/.test(q) && /\d{3,}/.test(question)) return true;
  if (/\b(?:\d[ -]?){13,19}\b/.test(question) && digits.length >= 13) return true; // card-like
  if (/(كلمه مروري هي|باسوردي|رمزي هو)/.test(q)) return true;
  return false;
}


/** Natural conversational fallback: never a dead-end "unavailable".
 *  Acknowledges, engages, is honest about limits, steers gently. */
function naturalFallback(question: string, history: AssistantTurn[]): AssistantAnswer {
  const q = normalizeAssistantText(question);
  const seed = Math.abs(history.length);
  const base = { links: [L.games, L.apps, L.support], handoff: false, topic: 'chat', confidence: 0.5,
    suggestions: ['كيفك؟', 'احكي لي نكتة', 'كيف أشحن لعبة؟'] };
  if (/(ههه|ها ها|lol|😂|🤣|😆)/i.test(question)) {
    const laughs = ['😂😂 ضحكتك وصلتني! يدوم عليك الضحك. شنو ضحّكك؟ احكي لي، أو اطلب نكتة مني.',
      'ههههه 😄 أحلى شيء الضحك. كمّل، أنا سامعك ومبسوط معك.',
      '🤣 ضحكة من القلب! عساها دوم. تبغي نكتة ثانية ولا نشوف المتجر؟'];
    return { ...base, text: laughs[seed % laughs.length] };
  }
  if (/^[\s\p{Extended_Pictographic}\uFE0F]+$/u.test(question.trim())) {
    return { ...base, text: '😊 وصلتني مشاعرك! أنا معك. قول لي بكلمة: دردشة، نكتة، ولا شحن لعبة؟' };
  }
  const math = question.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .match(/(-?\d+(?:\.\d+)?)\s*([+\-×x*/÷])\s*(-?\d+(?:\.\d+)?)/);
  if (math) {
    const a = parseFloat(math[1]); const b = parseFloat(math[3]); const op = math[2];
    const r = op === '+' ? a + b : op === '-' ? a - b : (op === '/' || op === '÷') ? (b === 0 ? NaN : a / b) : a * b;
    return { ...base, text: Number.isNaN(r) ? 'القسمة على صفر ما تنفع رياضياً 😄 جرّب أرقاماً ثانية، أو اسألني عن المتجر.'
      : `الناتج: ${Number.isInteger(r) ? r : r.toFixed(2)} 🧮 شفت؟ أقدر أساعد حتى برا المتجر. شنو بعد؟` };
  }
  const isQuestion = /[؟?]/.test(question) || /^(ما|من|لماذا|كيف|متى|اين|هل|شنو|ليش|علاش)\b/.test(q);
  const recentFallbacks = history.slice(-4).filter((t) => t.role === 'assistant' && t.topic === 'chat').length;
  if (isQuestion && recentFallbacks >= 2) {
    return {
      text: 'أحس أني ما جاوبتك على ما تريد بعد محاولتين، فالأفضل يتدخل إنسان من الدعم. اضغط «ملخص للدعم» أسفل المحادثة لنسخ ملخص جاهز، أو افتح صفحة الدعم مباشرة — دون كلمة مرور أو رمز تحقق أبداً.',
      links: [L.support, L.track],
      handoff: true,
      topic: 'handoff',
      confidence: 0.6,
      suggestions: ['كيف أشحن لعبة؟', 'كيف أدفع؟'],
    };
  }
  if (isQuestion) {
    const replies = [
      'سؤال حلو 🤔 بصراحة ما عندي معلومة مؤكدة عنه هنا، وما أخترع لك جواباً. تخصصي الأقوى هو المتجر: الشحن والاشتراكات والدفع والتتبع. اسألني عنها أو كمّل دردشة.',
      'هذا برا معلوماتي المؤكدة، فما أفتي فيه 😊 بس أقدر أجاوبك بدقة عن أقسام Amir Shop ودفعه المحلي وباقاته للمسجلين. شنو يهمك منها؟',
    ];
    return { ...base, text: replies[seed % replies.length] };
  }
  const words = q.split(' ').filter(w => w.length > 2);
  const echo = words.slice(0, 4).join(' ');
  const replies = [
    `فهمت عليك، كلامك عن «${echo}» وصلني 😊 كمّل لي أكثر، أنا سامعك. ومتى ما احتجت شحناً أو اشتراكاً قول لي.`,
    `آها، «${echo}»… موضوع يستاهل كلام 🌿 احكي لي زيادة، أو لو تبغي نغيّر الجو اطلب نكتة.`,
    `تمام، وصلتني فكرتك عن «${echo}» 👍 أنا معك خطوة بخطوة. شنو بعد؟`,
  ];
  return { ...base, text: replies[seed % replies.length] };
}

export function answerAssistant(question: string, history: AssistantTurn[] = []): AssistantAnswer {
  const trimmed = question.trim();
  if (!trimmed) return FALLBACK;
  if (looksSensitive(trimmed)) return SENSITIVE;
  if (/(ههه|😂|🤣)/.test(trimmed) || /[\d٠-٩]\s*[+\-×x*/÷]\s*[\d٠-٩]/.test(trimmed)) return naturalFallback(trimmed, history);

  if (/(كم الساعه|شو الوقت|الوقت الان|ما هو اليوم|تاريخ اليوم|اي يوم اليوم)/.test(normalizeAssistantText(trimmed))) {
    const now = new Date();
    const when = new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(now);
    return { text: `حسب ساعة جهازك الآن: ${when} 🕐 وأنا جاهز أخدمك في أي وقت.`, links: [L.games, L.support], handoff: false, topic: 'time', confidence: 0.95, suggestions: ['كيف أشحن لعبة؟', 'كيفك؟'] };
  }
  const product = productSearchAnswer(trimmed);
  const scored = scoreEntries(trimmed);
  if (product && /(كم|سعر|ابحث|عندكم|موجود|اشتراك|باقه|باقات)/.test(normalizeAssistantText(trimmed))) {
    const code = extractOrderCode(trimmed);
    void code;
    return product;
  }
  const top = scored[0];
  const normalized = normalizeAssistantText(trimmed);
  const wordCount = normalized.split(' ').filter(Boolean).length;

  // Conversation context: short follow-ups inherit the previous topic.
  const isFollowUp =
    FOLLOW_UP.test(normalized) ||
    (wordCount <= 4 && (TIME_FOLLOW_UP.test(normalized) || WHERE_FOLLOW_UP.test(normalized))) ||
    (wordCount <= 3 && (!top || top.score < 3));
  if (isFollowUp && history.length > 0) {
    const topicId = lastTopic(history);
    const entry = ENTRIES.find((e) => e.id === topicId);
    if (entry && (!top || top.score < 6 || FOLLOW_UP.test(normalized))) {
      if (TIME_FOLLOW_UP.test(normalized) && topicId !== 'auto-time') {
        const time = ENTRIES.find((e) => e.id === 'auto-time');
        if (time) return toAnswer({ entry: time, score: 7 });
      }
      if (entry.next) {
        return {
          text: entry.next,
          links: entry.links,
          handoff: entry.handoff ?? false,
          topic: entry.id,
          confidence: 0.75,
          suggestions: entry.suggestions,
        };
      }
      return toAnswer({ entry, score: 6 });
    }
  }

  if (!top || top.score < 1.6) return naturalFallback(trimmed, history);
  // Natural combined greeting: "السلام عليكم، كيفك؟" answers both parts.
  const ids = scored.map((x) => x.entry.id);
  if (ids.includes('greeting') && ids.includes('how-are-you')) {
    const how = ENTRIES.find((e) => e.id === 'how-are-you')!;
    return { text: `وعليكم السلام ورحمة الله وبركاته 👋 ${how.replies![Math.abs(history.length) % how.replies!.length]}`, links: how.links, handoff: false, topic: 'how-are-you', confidence: 0.95, suggestions: how.suggestions };
  }

  // Multi-intent: two strong, distinct topics joined in one question
  // (e.g. "كيف أدفع وأتتبع طلبي؟") get both answers, deduplicated links.
  const second = scored[1];
  if (
    second &&
    second.score >= 4 &&
    second.score >= top.score * 0.55 &&
    !(top.entry.id === 'greeting' && second.entry.id === 'greeting')
  ) {
    const links = [...top.entry.links];
    for (const link of second.entry.links) {
      if (!links.some((l) => l.href === link.href)) links.push(link);
    }
    return {
      text: `${top.entry.text}\n\n${second.entry.text}`,
      links: links.slice(0, 4),
      handoff: Boolean(top.entry.handoff || second.entry.handoff),
      topic: top.entry.id,
      confidence: Math.min(1, top.score / 9),
      suggestions: top.entry.suggestions,
    };
  }

  // Ambiguity: two near-equal weak matches → ask, don't guess.
  if (second && top.score < 5 && second.score >= top.score - 0.5 && wordCount <= 3) {
    return {
      text: 'حتى أجاوبك بدقة: هل تقصد أحد هذين؟ اختر الأقرب لسؤالك، أو اكتب سؤالك بتفصيل أكثر.',
      links: [...top.entry.links, ...second.entry.links].filter(
        (l, i, arr) => arr.findIndex((x) => x.href === l.href) === i,
      ).slice(0, 3),
      handoff: false,
      topic: 'clarify',
      confidence: 0.4,
      suggestions: [top.entry.suggestions[0], second.entry.suggestions[0]].filter(Boolean),
    };
  }

  return toAnswer(top, undefined, history.length);
}

export const ASSISTANT_QUICK_QUESTIONS = [
  'كيف أشحن لعبة؟',
  'كيف أدفع؟',
  'أين أتتبع طلبي؟',
  'ما هي محفظة النقاط؟',
  'ما أقسام المتجر؟',
  'عندي مشكلة في طلب',
] as const;

export const ASSISTANT_GREETING =
  'أهلاً بك في Amir Shop 🌟 اسألني عن الشحن، الدفع، الباقات، المحفظة، أو تتبع طلبك — أجاوبك فوراً من معلومات المتجر، وإن احتجت إنساناً أحوّلك للدعم. كلامك يبقى في متصفحك ولا يُرسل لأي جهة.';


/** Known store products the assistant can route to (no invented prices). */
const PRODUCTS: Array<{ names: string[]; label: string; href: string; kind: string }> = [
  { names: ['ببجي', 'pubg', 'شدات', 'يو سي', 'uc'], label: 'PUBG Mobile', href: '/games', kind: 'شحن لعبة' },
  { names: ['freefire', 'فري فاير', 'فريفاير', 'ff', 'جواهر فري'], label: 'Free Fire', href: '/games', kind: 'شحن لعبة' },
  { names: ['efootball', 'اي فوتبول', 'بيس'], label: 'eFootball', href: '/games', kind: 'شحن لعبة' },
  { names: ['فيفا', 'fifa', 'fc mobile', 'اف سي'], label: 'FC Mobile', href: '/games', kind: 'شحن لعبة' },
  { names: ['موبايل ليجندز', 'mobile legends'], label: 'Mobile Legends', href: '/games', kind: 'شحن لعبة' },
  { names: ['روبلوكس', 'roblox', 'روبوكس', 'robux'], label: 'Roblox', href: '/games', kind: 'شحن لعبة' },
  { names: ['كلاش اوف كلانس', 'clash of clans'], label: 'Clash of Clans', href: '/games', kind: 'شحن لعبة' },
  { names: ['كلاش رويال', 'clash royale'], label: 'Clash Royale', href: '/games', kind: 'شحن لعبة' },
  { names: ['براول', 'brawl'], label: 'Brawl Stars', href: '/games', kind: 'شحن لعبة' },
  { names: ['شاهد', 'shahid'], label: 'MBC Shahid', href: '/apps', kind: 'اشتراك تطبيق' },
  { names: ['سبوتيفاي', 'spotify'], label: 'Spotify', href: '/apps', kind: 'اشتراك تطبيق' },
  { names: ['chatgpt', 'شات جي بي تي', 'تشات جي بي تي'], label: 'ChatGPT', href: '/apps', kind: 'اشتراك ذكاء اصطناعي' },
  { names: ['كلود', 'claude'], label: 'Claude', href: '/apps', kind: 'اشتراك ذكاء اصطناعي' },
  { names: ['جيميني', 'gemini', 'جوجل اي'], label: 'Google AI / Gemini', href: '/apps', kind: 'اشتراك ذكاء اصطناعي' },
  { names: ['نتفليكس', 'netflix'], label: 'Netflix', href: '/apps', kind: 'اشتراك بث' },
];

/** Product-search intent (conversational-commerce pattern): route to the
 *  real section; packages/prices stay members-only, never invented here. */
export function productSearchAnswer(question: string): AssistantAnswer | null {
  const q = normalizeAssistantText(question);
  const product = PRODUCTS.find((item) => item.names.some((name) => q.includes(normalizeAssistantText(name))));
  if (!product) return null;
  const wantsPrice = /(كم|سعر|ثمن|باقه|باقات)/.test(q);
  if (product.label === 'Netflix') {
    return {
      text: 'لا أؤكد توفر خدمة بعينها من هنا، فالمتاح المعتمد هو ما يظهر داخل قسم التطبيقات والاشتراكات بعد تسجيل الدخول. افتح القسم وتحقق بنفسك، وإن لم تجدها فهي غير متاحة حالياً.',
      links: [L.apps, L.account],
      handoff: false,
      topic: 'product-search',
      confidence: 0.85,
      suggestions: ['ما أقسام المتجر؟', 'كيف أدفع؟'],
    };
  }
  return {
    text: `${product.label} موجود ضمن ${product.kind === 'شحن لعبة' ? 'قسم شحن الألعاب' : 'قسم التطبيقات والاشتراكات'} في Amir Shop.${wantsPrice ? ' الباقات والأسعار بالأوقية تظهر للمسجلين فقط، فلا أعطيك سعراً من عندي؛' : ''} افتح القسم واختر ${product.label}، سجّل دخولك لعرض الباقات المعتمدة الحالية، ثم أدخل بياناتك بدقة وادفع بوسيلة محلية وارفع إثبات التحويل.`,
    links: [
      { href: product.href, label: `فتح ${product.label}` },
      L.account,
      { href: '/catalog', label: 'تصفح المتجر كاملاً' },
    ],
    handoff: false,
    topic: 'product-search',
    confidence: 0.9,
    suggestions: ['كيف أدفع؟', 'كم يستغرق التنفيذ؟', 'أين أتتبع طلبي؟'],
  };
}

/** Extract an order code the visitor typed, to deep-link tracking. */
export function extractOrderCode(question: string): string | null {
  const latin = question.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const match = latin.match(/(?:AS|ORD|طلب|كود)?\s*[-#]?\s*([A-Z0-9]{4}(?:[ -][A-Z0-9]{2,6}){1,2}|[A-Z0-9]{6,12})\b/i);
  if (!match) return null;
  const code = match[1].replace(/[ -]/g, '').toUpperCase();
  if (code.length < 6 || code.length > 12 || !/\d/.test(code)) return null;
  return code;
}

const ALL_QUESTIONS = [
  ...ASSISTANT_QUICK_QUESTIONS,
  'كيف أشحن ببجي؟', 'كيف أشحن فري فاير؟', 'اشتراك شاهد', 'اشتراك سبوتيفاي',
  'اشتراك ChatGPT', 'اشتراك Claude', 'اشتراك Google AI', 'كيف أدفع ببنكيلي؟',
  'دفعت ولم يتغير وضع طلبي', 'أدخلت ID خاطئ، ماذا أفعل؟', 'نسيت كلمة المرور',
  'كيف أنشئ حساباً؟', 'هل توجد عروض وخصومات؟', 'كيف أستخدم الكوبون؟',
  'أريد استرداد المبلغ', 'كم يستغرق التنفيذ؟', 'ما هي محفظة النقاط؟',
  'ماذا أكتب في إثبات التحويل؟', 'عندي مشكلة في طلب', 'كيفك؟', 'السلام عليكم، كيفك؟', 'شو سويت اليوم؟', 'كيف الطقس؟', 'احكي لي نكتة', 'من أنت؟', 'شو تقدر تسوي؟',
];

/** Typing autocomplete over known questions (FAQ-search pattern). */
export function assistantSuggestionsFor(input: string): string[] {
  const q = normalizeAssistantText(input);
  if (q.length < 2) return [];
  return ALL_QUESTIONS.filter((item) => normalizeAssistantText(item).includes(q)).slice(0, 4);
}

/** Always-visible quick actions (quick-reply / canned-action pattern). */
export const ASSISTANT_ACTIONS = [
  { label: '🎮 شحن لعبة', question: 'كيف أشحن لعبة؟' },
  { label: '📱 اشتراكات', question: 'ما أقسام المتجر؟' },
  { label: '💳 الدفع', question: 'كيف أدفع؟' },
  { label: '📦 تتبع طلب', question: 'أين أتتبع طلبي؟' },
  { label: '👛 المحفظة', question: 'ما هي محفظة النقاط؟' },
  { label: '🏷️ العروض', question: 'هل توجد عروض وخصومات؟' },
] as const;
