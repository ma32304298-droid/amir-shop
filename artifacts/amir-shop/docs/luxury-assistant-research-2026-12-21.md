# بحث GitHub: فخامة الواجهة + محادثة عربية + مايك المساعد (2026-12-21)

## فخامة الواجهة — ما دُرس وما طُبّق
دُرس فعلياً: Magic UI (MIT، ~24k★)، React Bits (MIT+Commons Clause، ~55k★)،
Aceternity UI (ترخيص خاص — فكرة فقط)، Motion/GSAP/Anime.js، Paper Shaders
(Apache-2.0)، Three.js/R3F، tsParticles، canvas-confetti (ISC)، Lottie/Rive،
Pokémon Cards CSS (GPL-3.0 — فكرة فقط، لا نسخ)، Atropos/react-parallax-tilt
(MIT)، Embla/Swiper، Lenis، lite-youtube-embed (Apache-2.0)، Vidstack/Plyr،
Spline/Unicorn.

الحكم: لا مكتبة ثقيلة جديدة. طُبّق بتنفيذ CSS أصلي خفيف (transform/opacity/
background-position فقط، احترام prefers-reduced-motion، بلا فيديو ثقيل):
- شريط marquee ذهبي للمزايا (فكرة Magic UI) مع إيقاف عند hover.
- border-beam: ضوء يدور على إطار الشريط (فكرة Magic UI).
- شبكة ذهبية دقيقة في الهيرو (فكرة Aceternity grid).
- لمعة shine على زر الشراء الرئيسي (فكرة React Bits).
- ken-burns بطيء على صور الأقسام بدل فيديو عروض ثقيل على بيانات الهاتف.
مرفوض: Three.js/R3F (~230KB+)، Rive WASM، tsParticles المستمر، Lenis على
الهاتف، مشغلات فيديو كاملة لعرض ترويجي؛ الفيديو مستقبلاً facade بصورة
وpreload=none فقط إن توفر ملف قصير نملكه.

## محادثة عربية طبيعية
أنماط قواعد AIML/ChatterBot العربية ألهمت البنية (قصد + عبارات + ردود
متنوعة)؛ كل الردود المضافة نص أصلي، لا نسخ corpus. أضيف: كيفك/اشحالك/
ياك لباس/أخبارك/شلونك، شو سويت اليوم، الطقس (صدق: لا بيانات مباشرة)،
نكت، من أنت، قدراتك، وداع، مزاج، ملل، مدح، اعتذار، دردشة، وقت/تاريخ
من ساعة جهاز الزبون. السلام + كيفك يُجاب عنهما معاً. الأسعار تبقى
للمسجلين ولا تُخترع.

## مايك المساعد — التشخيص والإصلاح
Web Speech API ‏(SpeechRecognition) خدمة سحابية للمتصفح: غائبة في كثير
من متصفحات/ WebView أندرويد الداخلية، أو تفشل بـservice-not-allowed/
network/not-allowed. كان الزر يختفي أو يفشل بصمت. الآن: الزر ظاهر دائماً،
نتائج مؤقتة أثناء الكلام، ورسالة عربية واضحة لكل سبب مع بديل الكتابة
والإجراءات السريعة، وفحص HTTPS. لا ادعاء عمله في متصفح لا يدعمه.
