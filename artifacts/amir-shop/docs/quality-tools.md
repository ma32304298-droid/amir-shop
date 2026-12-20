# منظومة الجودة المجانية — Amir Shop

أُضيفت 2026-12-20 من قائمة الأدوات المئة (المجاني القوي النافع فقط)، وكلها مشغّلة فعلياً لا شكلية.

## ما يعمل الآن

| الأداة | الإصدار | الأمر | ماذا تفحص |
|---|---|---|---|
| Playwright | 1.66.1 | `pnpm --filter @workspace/amir-shop run test:e2e` | نقر كل صفحة/زر/نموذج عام، فيض أفقي، لقطات مرجعية 390/1440 |
| axe-core (عبر @axe-core/playwright) | 4.14.1 | ضمن test:e2e | إتاحة WCAG AA، لا مخالفات serious/critical |
| Vitest + Testing Library | 5.1.2 / 16.3.3 | `pnpm --filter @workspace/amir-shop run test:unit` | تسعير 1$ = 50 MRU، تدقيق إثبات الدفع، مكوّن الزر |
| Knip | 6.57.0 | `pnpm --filter @workspace/amir-shop run audit:knip` | كود/حزم/تصديرات ميتة (مخزون shadcn ui مستثنى موثقاً في knip.json) |
| Linkinator | 8.1.0 | `pnpm --filter @workspace/amir-shop run audit:links` | روابط معطلة على خادم المعاينة المحلي |
| Lighthouse CI | 0.18.0 | `pnpm --filter @workspace/amir-shop run audit:lighthouse` | أداء/إتاحة/SEO بحدود تحذيرية في lighthouserc.json |
| Gitleaks | v2 action | `.github/workflows/security.yml` | أسرار في المستودع وتاريخه |
| Semgrep | v1 action | `.github/workflows/security.yml` | قواعد p/react + p/typescript + p/secrets |
| OSV-Scanner | v2.3.5 action | `.github/workflows/security.yml` | ثغرات معروفة في pnpm-lock.yaml |

CI: وحدات Vitest وبوابة Knip في وظيفة البناء، وPlaywright مثبّت من devDependencies بدل تثبيت ad-hoc. ملحوظة 2026-12-20: دفع ملفي `.github/workflows/ci.yml` و`security.yml` رفضه GitHub بـ403 (صلاحية workflows غير ممنوحة لتطبيق Muse على المستودع)؛ الملفان جاهزان محلياً في الفرع ويُدفعان فور منح الصلاحية أو بدفع مباشر من المالك، وباقي المنظومة مدفوعة وتعمل محلياً.

## نتائج أول تشغيل (2026-12-20)

- Vitest: 8/8 ناجحة.
- Knip: وجد 77 ملفاً غير مستخدم أغلبها مخزون مكونات shadcn/ui وملفات e2e، وحزماً غير مستخدمة خارج المخزون (react-icons, @workspace/api-client-react وغيرها) — موثقة للتنظيف التدريجي، لم تُحذف دفعة واحدة. البوابة الآن نظيفة بالإعداد الموثق.
- Gitleaks: وجد مفتاح Supabase العام (anon) مكتوباً في `.replit`؛ أُزيلت القيم من الملف (تُضبط في Vercel/Replit secrets) وصار الفحص نظيفاً. المفتاح العام ليس سراً بذاته وحمايته RLS، لكن لا قيم في المستودع.
- Semgrep: 110 قواعد على 104 ملفات، 0 نتائج.
- OSV-Scanner: 55 ثغرة معروفة في تبعيات، أغلبها أدوات تطوير/بناء (fast-uri, vite, brace-expansion...) وبعضها عبر express في api-server غير المنشور على Vercel. التحديث داخل النطاقات لم يُزلها (قاعدة عمر الحزمة يوم واحد في المشروع تبطئ الأخذ). تُراجع دورياً عبر بوابة CI الأسبوعية؛ لا ترقية قسرية كاسرة دون اختبار.
- Linkinator: 9 روابط داخلية مفحوصة على المعاينة المحلية، لا روابط معطلة.
- Playwright + axe: 18/18 ناجحة بنقر فعلي (11 قديمة حُدّثت للتصميم الحالي بعد أن كشفتها الأداة، و7 جودة جديدة: كل الصفحات العامة بلا فيض على 390/1440، تنقل ونماذج وتبويبات حساب، axe على الحساب والتتبع، لقطات مرجعية).
- Lighthouse CI (desktop، معاينة محلية): أداء 96، إتاحة 100، ممارسات 96، SEO 100.

## مؤجل بقرار/حساب المستخدم

- Sentry وUmami وGrafana Cloud: تحتاج حسابات/مفاتيح المستخدم، لا تُفعّل دونها.
- pgTAP وBruno وk6 وMSW وShotSweep: خطوة تالية بعد استقرار الكتالوج وبيانات الاستقبال.
- إزالة حزم المخزون غير المستخدمة نهائياً: بعد قرار أي مكونات ui ستبقى للمستقبل.
