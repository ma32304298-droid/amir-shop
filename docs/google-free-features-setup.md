# Google free features — setup (2026-12-21)

Implemented in order: 1) Gemini assistant upgrade, 2) Cloudflare Turnstile,
3) Search Console readiness. Code is safe with no keys set: everything
degrades to today's behaviour.

## 1) Gemini assistant (free tier, server-side key)

- Server function: `api/assistant.js` (Vercel Function). Client:
  `src/lib/gemini-assistant.ts`, wired in `store-assistant.tsx`.
- The built-in assistant remains authoritative for prices, orders, payment,
  wallet and account. Gemini only answers short general questions the
  built-in assistant missed, with sensitive-pattern blocking on both client
  and server, length limit (500 chars), per-IP rate limit, and automatic
  fallback to the built-in answer on missing key / 429 / any error.
- Privacy: Google may use free-tier content to improve its products. Never
  send customer data, phone numbers, order numbers or payment proofs —
  the blockers enforce this, keep them.
- **Owner step (one):** in Vercel → project amir-shop → Settings →
  Environment Variables, add `GEMINI_API_KEY` = a free key from
  https://aistudio.google.com/apikey (Preview + Production, NOT prefixed
  with VITE_). Optional `GEMINI_MODEL` (default `gemini-2.5-flash-lite`).
  Redeploy. Until then the assistant works exactly as before.
- Note: the key Muse uses for Antigravity is in secure storage and is not
  copied into Vercel; create a separate key for the store so quotas and
  revocation stay independent.

## 2) Cloudflare Turnstile (free spam protection)

- Widget: `src/components/turnstile.tsx` on the account page
  (login/signup/password-reset). Server verification:
  `api/turnstile-verify.js`. The token is also passed to Supabase Auth
  (`captchaToken`), so enabling Supabase's native CAPTCHA gives full
  server-side enforcement.
- Disabled unless `VITE_TURNSTILE_SITE_KEY` is set — login cannot break
  from missing keys.
- **Owner steps:** Cloudflare dashboard → Turnstile → Add widget
  (domain: the store domain; add the Vercel preview domain too for
  testing). Then in Vercel env vars: `VITE_TURNSTILE_SITE_KEY` (public
  site key) and `TURNSTILE_SECRET_KEY` (secret, server only). Optionally
  also enable Supabase → Authentication → Bot and Abuse Protection →
  CAPTCHA (Turnstile) with the same secret. Redeploy.
- Order forms are behind login already; account forms are the spam surface.

## 3) Search Console readiness (no production domain yet)

- `index.html` carries a `google-site-verification` meta fed by
  `VITE_GOOGLE_SITE_VERIFICATION` (empty until launch).
- `public/robots.txt` allows indexing, blocks admin/account/orders/wallet/
  library/checkout, and has a commented Sitemap line.
- **At launch, after choosing the production domain:**
  1. Add the domain property in https://search.google.com/search-console
     (DNS verification preferred, or HTML tag → put its content value in
     Vercel env `VITE_GOOGLE_SITE_VERIFICATION` and redeploy).
  2. Generate `public/sitemap.xml` with absolute URLs for /, /games,
     /apps, /offers, /track, /support on the real domain; uncomment the
     Sitemap line in robots.txt with that domain.
  3. Submit the sitemap in Search Console; set Supabase Site URL and
     Vercel production env flags at the same time.
