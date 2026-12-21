# Amir Shop — Owner Activation Checklist (free options)

Updated 2026-12-21. Nothing here invents owner data: each item is
either already enabled, prepared and waiting for owner data, or not
free. Secrets never go in chat and never in `VITE_*` variables.

## Enabled / prepared in code
- Google sign-in: live (Supabase provider + store button).
- Header account menu after sign-in (avatar/initial, orders, wallet,
  library, admin for admins, sign out).
- Payment-proof image compression before upload (legible text kept).
- Heavy home effects deferred to browser idle.
- Contextual assistant chips on track/support/order/wallet/account.
- Copy button for receiving account number + tappable QR enlargement.
- Coupons UI behind `VITE_FEATURE_COUPONS`: safe to enable in
  Preview; discount economics are whatever codes the owner creates
  in Admin → Coupons. No code = no discount.

## Prepared, waiting for owner data (exact steps)
### Support links
Set in Vercel env (Preview + Production at launch), then redeploy:
`VITE_SUPPORT_WHATSAPP_URL=https://wa.me/222XXXXXXXX`,
`VITE_SUPPORT_TELEGRAM_URL=https://t.me/username`,
`VITE_SUPPORT_EMAIL=...`, `VITE_SUPPORT_HOURS=...`,
`VITE_DELIVERY_NOTE=...`. Until then channels show honestly as
unavailable/coming soon. Needed from owner: the real links/hours.

### Telegram owner alerts (server-side)
Code ready: `supabase/functions/notify-owner-telegram/index.ts`.
Owner steps: create bot via @BotFather, message it once, then set
Supabase Edge Function secrets `TELEGRAM_BOT_TOKEN`,
`TELEGRAM_OWNER_CHAT_ID`, `WEBHOOK_SECRET`; deploy the function;
add Database Webhooks on INSERT `orders` + `payment_proofs` with
header `x-webhook-secret`; set `VITE_FEATURE_OWNER_TELEGRAM_NOTIFY=true`.
Token stays server-side only.

### Receiving accounts / QR
UX is ready (copy + QR). Needed from owner: verified active
Bankily/Masrivi/Sedad/Binance account numbers (and QR images) entered
in Admin → payment accounts. No numbers are hard-coded anywhere.

### Points wallet
System built, intentionally "coming soon" until automatic top-up
exists. Do not open real point charging yet. Activation later:
DB flag + `VITE_FEATURE_POINTS_WALLET=true` + owner points pricing.

### Facebook sign-in (free, but review for public)
Possible free with a Meta app (developers.facebook.com): create app,
add Facebook Login, redirect URI
`https://tzgahaybykspmmieaxpa.supabase.co/auth/v1/callback`, enable
`public_profile` + `email` permissions, paste App ID/Secret into
Supabase Auth → Facebook himself (never chat), then set
`VITE_FEATURE_FACEBOOK_AUTH=true`. Development mode only allows
app-role users; public use needs Meta App Review (privacy policy URL,
app icon/domain, screencast, 1–5 business days typical). No business
Page is required for the login app itself.

## Not free
### Apple sign-in
Requires a paid Apple Developer Program membership (annual fee) for
Sign in with Apple on the web. Kept honestly as "coming soon" until
the owner decides to pay. No code change needed beyond Supabase
provider setup + `VITE_FEATURE_APPLE_AUTH=true` at that time.
