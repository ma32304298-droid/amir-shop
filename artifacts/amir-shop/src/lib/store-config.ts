/**
 * Amir Shop feature flags & support configuration.
 *
 * Everything here is configuration, not hard-coded business data:
 * - Support links come from VITE_* env vars (set in Vercel / admin settings).
 *   Empty value = channel hidden or shown as "coming soon". Never invent
 *   phone numbers, emails, or usernames here.
 * - Automatic top-up is fully wired behind `autoTopup.enabled`; it stays
 *   "coming soon" until a provider is connected server-side.
 * - New-order Telegram notification to the owner is a server-side job
 *   (Supabase Edge Function / webhook). The bot token must NEVER ship in
 *   the browser bundle; only the public on/off flag lives here.
 */

const env = import.meta.env as Record<string, string | undefined>;

function clean(value: string | undefined): string {
  return (value ?? '').trim();
}

export const storeConfig = {
  features: {
    /** Automatic (instant) top-up via a provider. System ready, provider pending. */
    autoTopup: { enabled: clean(env.VITE_FEATURE_AUTO_TOPUP) === 'true' },
    /** Apps & subscriptions section (Netflix, Shahid, AI, ...). */
    appSubscriptions: { enabled: true },
    /** Offers / deals section. */
    offers: { enabled: true },
    /** Wallet, coupons, loyalty etc. exist in the app; keep visible. */
    wallet: { enabled: true },
    /** Points wallet: system ready, activates with automatic top-up. */
    pointsWallet: { enabled: clean(env.VITE_FEATURE_POINTS_WALLET) === 'true' },
    coupons: { enabled: clean(env.VITE_FEATURE_COUPONS) === 'true' },
    /** Social login (Google/Apple/Facebook via Supabase Auth OAuth).
     *  Master flag VITE_FEATURE_SOCIAL_AUTH plus a per-provider flag, so a
     *  provider only appears active after it is really configured in
     *  Supabase Auth; the rest keep showing "coming soon" honestly.
     *  Google was enabled in Supabase on 2026-12-21, so it follows the
     *  master flag unless VITE_FEATURE_GOOGLE_AUTH=false. Apple/Facebook
     *  stay off until their own flag is set to true. */
    socialAuth: {
      enabled: clean(env.VITE_FEATURE_SOCIAL_AUTH) === 'true',
      providers: {
        google:
          clean(env.VITE_FEATURE_SOCIAL_AUTH) === 'true' &&
          clean(env.VITE_FEATURE_GOOGLE_AUTH) !== 'false',
        apple:
          clean(env.VITE_FEATURE_SOCIAL_AUTH) === 'true' &&
          clean(env.VITE_FEATURE_APPLE_AUTH) === 'true',
        facebook:
          clean(env.VITE_FEATURE_SOCIAL_AUTH) === 'true' &&
          clean(env.VITE_FEATURE_FACEBOOK_AUTH) === 'true',
      },
    },
    /** Admin operations center: KPIs, reminders, search, exports, event log, ops tasks. */
    opsCenter: { enabled: clean(env.VITE_FEATURE_OPS_CENTER) !== 'false' },
    /** Owner notification on new order (server-side Telegram). */
    ownerOrderNotification: {
      enabled: clean(env.VITE_FEATURE_OWNER_TELEGRAM_NOTIFY) === 'true',
      channel: 'telegram' as const,
    },
  },
  support: {
    /** e.g. https://wa.me/222XXXXXXXX — set via env, never hard-code. */
    whatsappUrl: clean(env.VITE_SUPPORT_WHATSAPP_URL),
    /** e.g. https://t.me/username */
    telegramUrl: clean(env.VITE_SUPPORT_TELEGRAM_URL),
    /** e.g. support@example.com */
    email: clean(env.VITE_SUPPORT_EMAIL),
    /** Free-text support hours shown only when configured. */
    hours: clean(env.VITE_SUPPORT_HOURS),
    /** Owner note shown on the support page only when configured. */
    note: clean(env.VITE_SUPPORT_NOTE),
  },
  /** Delivery/support promises are settings, not fixed claims. */
  promises: {
    deliveryNote: clean(env.VITE_DELIVERY_NOTE),
  },
} as const;

export type SupportChannel = {
  key: 'whatsapp' | 'telegram' | 'email';
  href: string | null;
};

export function supportChannels(): SupportChannel[] {
  const { whatsappUrl, telegramUrl, email } = storeConfig.support;
  return [
    { key: 'whatsapp', href: whatsappUrl || null },
    { key: 'telegram', href: telegramUrl || null },
    { key: 'email', href: email ? `mailto:${email}` : null },
  ];
}
