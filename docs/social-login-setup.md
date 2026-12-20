# تفعيل تسجيل الدخول الاجتماعي (Google / Apple / Facebook)

الحالة المتحقق منها 2026-12-20 عبر Supabase Management API: كل المزودين
الاجتماعيين معطّلون (`external_google_enabled=false` وكذلك Apple وFacebook)،
والبريد وحده مفعّل. الواجهة جاهزة: أزرار Google وApple وFacebook في صفحة
الحساب مربوطة بـ `supabase.auth.signInWithOAuth` خلف علم
`VITE_FEATURE_SOCIAL_AUTH`، وتظهر «ستتوفر قريبًا» حتى يُفعَّل المزود والعلم.

## خطوات تفعيل Google (ينفذها المالك بنفسه، الأسرار لا تمر بالشات أبداً)

1. افتح Google Cloud Console وأنشئ مشروعاً (أو اختر مشروعاً موجوداً).
2. APIs & Services ← OAuth consent screen: اختر External، املأ اسم التطبيق
   Amir Shop وبريد الدعم، واحفظ.
3. APIs & Services ← Credentials ← Create Credentials ← OAuth client ID:
   النوع Web application.
4. في Authorized redirect URIs أضف رابط Supabase التالي بالضبط:
   `https://tzgahaybykspmmieaxpa.supabase.co/auth/v1/callback`
5. انسخ Client ID وClient Secret من Google.
6. افتح Supabase Dashboard ← مشروع Amir Shop ← Authentication ←
   Sign In / Providers ← Google: فعّله والصق Client ID وClient Secret هناك
   بنفسك واحفظ. لا ترسلهما في الشات أو المجموعة أبداً.
7. في Supabase ← Authentication ← URL Configuration: ضع Site URL على
   نطاق المتجر النهائي، وأضف روابط إعادة التوجيه المسموحة، منها رابط
   المعاينة الحالي منتهياً بـ `/account` ونطاق الإنتاج عند إطلاقه.
   (الحالة الحالية: Site URL ما زال `http://localhost:3000` وقائمة
   السماح فارغة، ويجب تصحيحهما قبل تفعيل الدخول الاجتماعي.)
8. بعد ذلك فعّل علم الواجهة في Vercel:
   `VITE_FEATURE_SOCIAL_AUTH=true` ثم أعد النشر، وجرّب الدخول بحساب Google
   حقيقي وتأكد من الوصول لصفحة طلباتي وإنشاء صف الملف الشخصي.

## Apple وFacebook

نفس النمط: إنشاء تطبيق عند المزود (Apple Developer / Meta for Developers)،
رابط إعادة التوجيه نفسه أعلاه، ثم لصق المعرّف والسر في Supabase Dashboard
← Authentication ← Providers. Apple يتطلب حساب مطور مدفوعاً عادة؛ Facebook
يتطلب تطبيق Meta ومراجعة للتطبيق قبل الإطلاق العام.
