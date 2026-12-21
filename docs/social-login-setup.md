# تفعيل تسجيل الدخول الاجتماعي (Google / Apple / Facebook)

## الحالة المتحقق منها 2026-12-21 مساءً

- Google مفعّل في Supabase (`external_google_enabled=true`، تحقق عبر
  Management API). المالك أنشأ عميل OAuth جديداً في مشروع Google Cloud
  `amir-shop-518420` وأدخل بياناته بنفسه في Supabase؛ العميل الأول الذي ظهر
  سره في الشات حُذف ولم يُستخدم. الأسرار لا تمر بالشات أبداً.
- Apple وFacebook ما زالا معطّلين في Supabase
  (`external_apple_enabled=false`، `external_facebook_enabled=false`)،
  ويجب أن يبقيا «ستتوفر قريبًا» في الواجهة حتى يُفعَّلا فعلاً.
- روابط Supabase Auth صُححت (PATCH ثم قراءة راجعة، 2026-12-21):
  - Site URL: `https://amir-shop-z5inv4ahs-amir-86ce.vercel.app`
    (معاينة فرع `build/full-store-v1` الحالية، commit `4c09354`).
  - قائمة السماح: المعاينة الحالية `/account` و`/**`، ونمط معاينات
    الفريق `https://amir-shop-*-amir-86ce.vercel.app/account` و`/**`،
    و`http://localhost:3000/account` و`/**` للتطوير المحلي.
  - عند إطلاق دومين إنتاجي: حدّث Site URL إلى الدومين وأضفه لقائمة
    السماح، وأعد تقييم إبقاء أنماط المعاينة/localhost.
- علم الواجهة `VITE_FEATURE_SOCIAL_AUTH=true` أُنشئ في Vercel لبيئتي
  Preview وDevelopment فقط (لا Production). لا يؤثر في أي نشر قائم حتى
  إعادة النشر.
- تحذير ترتيب: الكود المنشور حالياً يربط الأزرار الثلاثة بالعلم الواحد،
  فإعادة نشر قبل دفع تعديل «مزود لكل علم» ستفعّل Apple/Facebook ظاهرياً
  وهما معطّلان في Supabase. التعديل المطلوب (مجهّز محلياً، بانتظار موافقة
  تشغيل/دفع بعد تنبيه أمان): Google يتبع العلم الرئيسي
  (`VITE_FEATURE_GOOGLE_AUTH=false` يعطّله)، وApple/Facebook لا يعملان
  إلا بعلميهما `VITE_FEATURE_APPLE_AUTH=true` /
  `VITE_FEATURE_FACEBOOK_AUTH=true` بعد تفعيلهما في Supabase.
- وضع الاختبار (testing mode): تطبيق Google الخارجي (External) يبدأ
  مقيداً بمستخدمي اختبار مدرجين في Google Auth Platform ← Audience.
  قبل أن يدخل عملاء عاديون: إما نشر التطبيق (Publish app، وقد يتطلب
  تحقق Google حسب النطاقات)، أو إضافة حسابات الاختبار يدوياً. نطاقات
  الدخول الأساسية (openid/email/profile) عادة لا تتطلب تحققاً موسعاً،
  لكن النشر خطوة مالك في Google Console.
- ما لم يُختبر بعد: دخول Google حقيقي بحساب المالك، والوصول لطلباتي،
  وإنشاء صف الملف الشخصي. لا يُدّعى نجاحه قبل تجربته.

## خطوات تفعيل Google (تمت، للمرجع — الأسرار لا تمر بالشات أبداً)

1. Google Cloud Console ← مشروع `amir-shop-518420`.
2. Google Auth Platform: اسم التطبيق Amir Shop، Audience = External.
3. OAuth client ID من نوع Web application، وفي Authorized redirect URIs:
   `https://tzgahaybykspmmieaxpa.supabase.co/auth/v1/callback`
4. المالك يلصق Client ID وClient Secret بنفسه في Supabase Dashboard ←
   Authentication ← Sign In / Providers ← Google ويفعّله ويحفظ.
5. Supabase ← Authentication ← URL Configuration كما في الحالة أعلاه.
6. Vercel: `VITE_FEATURE_SOCIAL_AUTH=true` (Preview/Development)، ثم
   إعادة نشر معاينة الفرع بعد دفع تعديل المزود-لكل-علم، واختبار بصري
   ونقرات، ثم دخول حقيقي بحساب المالك.

## Apple وFacebook

نفس النمط: إنشاء تطبيق عند المزود (Apple Developer / Meta for Developers)،
رابط إعادة التوجيه نفسه أعلاه، ثم لصق المعرّف والسر في Supabase Dashboard
← Authentication ← Providers، وبعدها فقط ضبط علم المزود في Vercel.
Apple يتطلب حساب مطور مدفوعاً عادة؛ Facebook يتطلب تطبيق Meta ومراجعة
للتطبيق قبل الإطلاق العام.

## مراجعة Antigravity لصفحة الحساب (2026-12-21، قراءة فقط)

راجع Antigravity (agy-free، gemini-4-hydrogen-low، وضع plan) صفحة الحساب
واقترح، واعتُمدت الاقتراحات التالية للتطبيق مع تعديل المزود-لكل-علم:
أزرار المزودين المعطّلين `disabled` فعلياً لا قابلة للنقر؛ قراءة أخطاء
OAuth من `location.hash` أيضاً لا من query فقط؛ فصل رسالة إلغاء المستخدم
عن رسالة وضع الاختبار/التحقق بالعربية؛ شارة «ستتوفر قريبًا» داكنة عالية
التباين؛ إخفاء ملاحظة Google عند تعطيله؛ حشوة أخف على الجوال وحلقة
تركيز لزر الإرسال. لم تُنفذ بعد بسبب تنبيه أمان أوقف تشغيل/دفع الكود
محلياً حتى موافقة المالك.

## التنفيذ والتحقق 2026-12-21 (بعد موافقة المالك على التشغيل/البناء/الاختبار/الدفع)

- طُبّق تعديل «مزود لكل علم»: Google مفعّل بالعلم الرئيسي، وApple/Facebook
  «ستتوفر قريبًا» وأزرارهما معطّلة فعلياً (`disabled`) حتى تفعيلهما في
  Supabase وضبط علميهما. أخطاء OAuth عربية من query وhash، حالة تحميل لكل
  مزود، aria/focus، وحفظ `?next=` (مسار داخلي آمن فقط) عبر الدخول
  الاجتماعي والبريد.
- مكاسب Antigravity السريعة المنفذة معه: بحث الهيدر `?search=` يقرأه
  الكتالوج ويزامنه، وإعدادات QueryClient (staleTime 45s، retry 1).
- تحقق محلي على نفس الملفات: typecheck ناجح، Vitest 41/41، بناء Vite
  ناجح، Playwright quality 9/9 وstorefront 15/15 (منها اختبار أزرار
  Google/Apple/Facebook وبحث الهيدر)، ولقطات هاتف 390 وسطح مكتب 1440
  لصفحة الحساب. أخطاء console المحلية الوحيدة كانت اتصال Supabase
  التجريبي المحلي (127.0.0.1:54321) المتوقع في بيئة الاختبار.
- ما زال غير مختبر: دخول Google حقيقي بحساب المالك وإنشاء الملف
  الشخصي، ونشر تطبيق Google أو إضافة مستخدمي اختبار، والدومين الإنتاجي.
