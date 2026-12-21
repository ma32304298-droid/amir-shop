// Amir Shop — owner Telegram alert on new order / payment proof.
//
// SERVER-SIDE ONLY. The bot token lives in Supabase Edge Function
// secrets (TELEGRAM_BOT_TOKEN, TELEGRAM_OWNER_CHAT_ID) and must NEVER
// be placed in a VITE_* variable or shipped to the browser.
//
// Activation (owner steps, see docs/owner-activation-checklist.md):
//   1. Create a bot with @BotFather, send it one message.
//   2. supabase secrets set TELEGRAM_BOT_TOKEN=... TELEGRAM_OWNER_CHAT_ID=...
//   3. supabase functions deploy notify-owner-telegram
//   4. Add a Database Webhook on INSERT into orders and payment_proofs
//      pointing at this function, with a shared secret header
//      x-webhook-secret matching WEBHOOK_SECRET below.
//   5. Set VITE_FEATURE_OWNER_TELEGRAM_NOTIFY=true (public flag only).

const BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '';
const OWNER_CHAT_ID = Deno.env.get('TELEGRAM_OWNER_CHAT_ID') ?? '';
const WEBHOOK_SECRET = Deno.env.get('WEBHOOK_SECRET') ?? '';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  if (!BOT_TOKEN || !OWNER_CHAT_ID) {
    return new Response('telegram secrets not configured', { status: 503 });
  }
  if (WEBHOOK_SECRET && req.headers.get('x-webhook-secret') !== WEBHOOK_SECRET) {
    return new Response('unauthorized', { status: 401 });
  }

  let payload: { table?: string; record?: Record<string, unknown> } = {};
  try {
    payload = await req.json();
  } catch {
    return new Response('bad json', { status: 400 });
  }

  const record = payload.record ?? {};
  const lines =
    payload.table === 'payment_proofs'
      ? [
          '🧾 إثبات دفع جديد في Amir Shop',
          `الطلب: #${record.order_id ?? '—'}`,
          'راجع الإثبات في لوحة الإدارة قبل الاعتماد.',
        ]
      : [
          '🛒 طلب جديد في Amir Shop',
          `رقم الطلب: #${record.id ?? '—'}`,
          `المعرّف: ${record.customer_identifier ?? '—'}`,
          'بانتظار إثبات الدفع والتحقق اليدوي.',
        ];

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: OWNER_CHAT_ID, text: lines.join('\n') }),
  });
  if (!res.ok) return new Response('telegram send failed', { status: 502 });
  return new Response('ok', { status: 200 });
});
