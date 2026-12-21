# Amir Shop — Whole-Site Improvement Plan (Prioritized)

**Scope:** Read-only architectural & UX review of `artifacts/amir-shop` (Arabic RTL Mauritanian digital store, React/Vite/Tailwind + Supabase, mobile-first mid-range Android).

---

## (A) Safe Quick Wins Now (Code-Only, No New Business Data)

### 1. Sync `catalog.tsx` URL `?search=` query parameter on mount
- **Why:** `shell.tsx` navigates to `/catalog?search=<query>` from the header search bar, but `catalog.tsx` only reads `?category=` on mount and initializes `search` to `''`—so header searches land on an unfiltered catalog.
- **Effort:** S
- **Already exists partially:** [shell.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/components/shell.tsx#L53-L57) (navigates with `?search=`), [catalog.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/pages/catalog.tsx#L73-L79) (reads `?category=` only).
- **Risk:** Low. Purely additive URL param initialization.

### 2. Preserve return URL (`?next=`) through `/account` login & Google OAuth
- **Why:** `account.tsx` always redirects OAuth returns and password recovery to `/orders`. A user who clicks "Sign in" from `/catalog` or `/order/:gameId/:packageId` loses their place and has to navigate back manually.
- **Effort:** S
- **Already exists partially:** [account.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/pages/account.tsx#L67-L82) (handles `?oauth=1` and redirects to `/orders`).
- **Risk:** Low. Validate `next` is a same-origin relative path (starts with `/`, not `//`) to prevent open-redirect.

### 3. Add client-side image compression / size guard before `payment-proofs` upload
- **Why:** Mid-range Android cameras produce 3–8 MB screenshots/photos. Uploading raw files over mobile data in `order-form.tsx` increases failure rates and slows checkout.
- **Effort:** M
- **Already exists partially:** [order-form.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/pages/order-form.tsx#L131-L137) (uploads `proofFile` directly to `payment-proofs`).
- **Risk:** Low. Keep original file fallback if canvas compression fails; ensure receipt text remains legible (e.g., max width 1600px, JPEG/WebP quality ~0.82).

### 4. Defer `ShowcaseCarousel` & `HeroShader` until idle / viewport on mid-range Android
- **Why:** `home.tsx` lazy-loads `HeroShader` and `ShowcaseCarousel` immediately on mount. On mid-range Android, WebGL/shader initialization and carousel hydration compete with first-paint and tap responsiveness.
- **Effort:** S
- **Already exists partially:** [home.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/pages/home.tsx#L10-L11) (`lazy()` imports), [motion-fx.ts](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/lib/motion-fx.ts#L1-L26) (already defers GSAP + respects `prefers-reduced-motion`).
- **Risk:** Low. Use `requestIdleCallback` (with `setTimeout` fallback) or `IntersectionObserver` for `ShowcaseCarousel`.

### 5. Surface `StoreAssistant` contextual quick-prompts on `/track`, `/support`, and `/order`
- **Why:** First-time buyers in Mauritania often hesitate at manual bank transfer steps or order tracking. Contextual starter chips inside the existing Arabic assistant reduce support load without inventing any claims.
- **Effort:** S
- **Already exists partially:** [shell.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/components/shell.tsx#L8) (`StoreAssistant` mounted globally).
- **Risk:** Low. Read-only UI chips; no changes to assistant backend logic.

### 6. Add `QueryClient` sensible defaults (`staleTime`, `retry: 1`) in `App.tsx`
- **Why:** `new QueryClient()` in `App.tsx` uses default `staleTime: 0` and `retry: 3`, causing redundant refetches on mobile tab switches and slow failure feedback on flaky connections.
- **Effort:** S
- **Already exists partially:** [App.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/App.tsx#L41) (`const queryClient = new QueryClient()`).
- **Risk:** Low. Keep `staleTime` modest (e.g., 30–60s) so order statuses still refresh promptly.

---

## (B) Owner Decision / Data Needed

### 7. Configure `VITE_SUPPORT_*` & `VITE_DELIVERY_NOTE` env vars for Trust & Support
- **Why:** `store-config.ts` hides or marks support channels as "coming soon" when `VITE_SUPPORT_WHATSAPP_URL`, `VITE_SUPPORT_TELEGRAM_URL`, `VITE_SUPPORT_EMAIL`, `VITE_SUPPORT_HOURS`, and `VITE_DELIVERY_NOTE` are empty. Real, verified channels are the #1 trust signal for manual bank transfers.
- **Effort:** S (config only)
- **Already exists fully:** [store-config.ts](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/lib/store-config.ts#L60-L76).
- **Risk:** None (owner supplies verified links/hours).

### 8. Enable `VITE_FEATURE_OWNER_TELEGRAM_NOTIFY` + Edge Function for instant order alerts
- **Why:** Manual payment verification speed determines conversion/repeat orders. Server-side Telegram alerts notify the owner the moment a customer uploads a payment proof.
- **Effort:** M (if Edge Function not yet deployed) / S (if only env flag)
- **Already exists partially:** [store-config.ts](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/lib/store-config.ts#L54-L58) (`ownerOrderNotification` flag).
- **Risk:** Medium. Bot token must remain strictly server-side (Supabase Edge Function / webhook), never in `VITE_*`.

### 9. Decide rollout timing for `VITE_FEATURE_COUPONS` & `VITE_FEATURE_POINTS_WALLET`
- **Why:** Both features have UI/admin pages (`/admin/coupons`, `/admin/wallet`, `/wallet`) wired behind feature flags in `store-config.ts`, currently gated off by default. Activating coupons for launch campaigns can lift repeat orders.
- **Effort:** S (flag) + owner campaign rules
- **Already exists fully:** [store-config.ts](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/lib/store-config.ts#L31-L32), [App.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/App.tsx#L65-L84).
- **Risk:** Medium. Requires owner-defined discount/points economics before enabling.

### 10. Review `catalog.tsx` 7-day `source_verified_at` freshness window
- **Why:** `catalog.tsx` hides any `catalog_products` row whose `source_verified_at` is older than 7 days. If the owner doesn't re-verify prices weekly, the catalog silently empties for members.
- **Effort:** S
- **Already exists fully:** [catalog.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/pages/catalog.tsx#L87-L94).
- **Risk:** Medium. Widening or automating this is a business/pricing-freshness decision for the owner.

### 11. Align `payment_accounts` QR / account copy-to-clipboard UX with owner bank accounts
- **Why:** In `order-form.tsx`, customers must transfer via Bankily/Masrivi/Sedad before uploading proof. Ensuring every active `payment_method` has an active `payment_accounts` row with clear copyable number/QR reduces failed transfers.
- **Effort:** S
- **Already exists partially:** [order-form.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/pages/order-form.tsx#L60-L81) (filters methods by active `payment_accounts`).
- **Risk:** Low. Owner must verify active account numbers/QRs in admin.

### 12. Decide whether to enable Apple / Facebook OAuth (`VITE_FEATURE_APPLE_AUTH`, `VITE_FEATURE_FACEBOOK_AUTH`)
- **Why:** Google OAuth is live; Apple/Facebook buttons show "coming soon" until configured in Supabase Auth and toggled in `store-config.ts`.
- **Effort:** M (Supabase provider setup) + S (env flag)
- **Already exists fully:** [account.tsx](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/pages/account.tsx#L10-L24), [store-config.ts](file:///home/hatch/workspace/tmp-google-login/artifacts/amir-shop/src/lib/store-config.ts#L40-L50).
- **Risk:** Low. Keep disabled until Supabase OAuth credentials are verified.

---
## مراجعة Muse لهذه الاقتراحات (2026-12-21)
- تحققت بالقراءة من بنود 1 و3 و4 و6: بحث الهيدر يرسل `?search=` والكتالوج
  لا يقرأه (خلل حقيقي)، رفع إثبات الدفع دون ضغط، `QueryClient` دون
  إعدادات، والمكونات الثقيلة lazy لكن تُحمّل فوراً.
- البنود 7 و8 و11 معروفة أصلاً كبيانات مالك معلقة (روابط دعم، حسابات
  استلام، بوت Telegram خادمي). البند 10 مغطى بـ cron إعادة التحقق كل
  6 أيام. البند 9 قرار مالك اقتصادي، والمحفظة مقصودة «قريباً» حتى
  الشحن الآلي. البند 12 هو موضوع وثيقة تسجيل الدخول الاجتماعي.
- لم يُنفذ أي بند بعد: تنبيه أمان أوقف تشغيل/دفع كود المشروع محلياً حتى
  موافقة المالك، وحصة Gemini المجانية اليومية نفدت أثناء المراجعة
  فأُكمل سؤال الموقع كله عبر مسار خطة Antigravity.

## حالة التنفيذ 2026-12-21 مساءً
نُفذت البنود 1 (بحث الهيدر) و2 (حفظ ?next=) و6 (QueryClient) مع تفعيل
Google، واختُبرت محلياً (typecheck/Vitest/Playwright/لقطات). البنود
3 و4 و5 مؤجلة لدفعة لاحقة، و7–12 قرارات/بيانات مالك كما هي.
