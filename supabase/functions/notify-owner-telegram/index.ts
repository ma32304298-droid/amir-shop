// Amir Shop — owner Telegram alert on new order / payment proof.
//
// SERVER-SIDE ONLY. The bot token must NEVER be placed in a VITE_*
// variable or shipped to the browser, and must never be logged.
//
// Config resolution order:
//   1. Edge Function secrets TELEGRAM_BOT_TOKEN / TELEGRAM_OWNER_CHAT_ID.
//   2. private.telegram_alert_config (singleton row, service-role only),
//      read through the service-role-only RPC telegram_alert_config_get.
//
// One-time setup (used when the dashboard is unavailable):
//   POST ?setup=1  with header x-webhook-secret: <WEBHOOK_SECRET>
//   body { "bot_token": "...", "owner_chat_id": "..." }
//   Saves only if the config table is still empty; afterwards it always
//   refuses (409). The token is never echoed back or logged.
//
// Webhooks: Database triggers on INSERT into orders and payment_proofs
// POST { table, record, type } here with the x-webhook-secret header.

const ENV_BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '';
const ENV_OWNER_CHAT_ID = Deno.env.get('TELEGRAM_OWNER_CHAT_ID') ?? '';
const WEBHOOK_SECRET = Deno.env.get('WEBHOOK_SECRET') ?? '';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

type AlertConfig = { bot_token: string; owner_chat_id: string };

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        apikey: SERVICE_ROLE_KEY,
        authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function loadConfig(): Promise<AlertConfig | null> {
  if (ENV_BOT_TOKEN && ENV_OWNER_CHAT_ID) {
    return { bot_token: ENV_BOT_TOKEN, owner_chat_id: ENV_OWNER_CHAT_ID };
  }
  const rows = await rpc<AlertConfig[]>('telegram_alert_config_get', {});
  const row = Array.isArray(rows) ? rows[0] : null;
  if (row?.bot_token && row?.owner_chat_id) return row;
  return null;
}

async function sendTelegram(cfg: AlertConfig, text: string): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${cfg.bot_token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.owner_chat_id, text }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'x-webhook-secret, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
};

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...CORS_HEADERS },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  if (!WEBHOOK_SECRET) return json({ error: 'webhook secret not configured' }, 503);
  if (req.headers.get('x-webhook-secret') !== WEBHOOK_SECRET) {
    return json({ error: 'unauthorized' }, 401);
  }

  const url = new URL(req.url);

  // ---- One-time setup -------------------------------------------------
  if (url.searchParams.get('setup') === '1') {
    let body: { bot_token?: unknown; owner_chat_id?: unknown } = {};
    try {
      body = await req.json();
    } catch {
      return json({ error: 'bad json' }, 400);
    }
    const botToken = typeof body.bot_token === 'string' ? body.bot_token.trim() : '';
    const chatId =
      typeof body.owner_chat_id === 'string' || typeof body.owner_chat_id === 'number'
        ? String(body.owner_chat_id).trim()
        : '';
    // Shape check only; values are never logged or echoed.
    if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(botToken) || !/^-?\d+$/.test(chatId)) {
      return json({ error: 'invalid bot_token or owner_chat_id shape' }, 400);
    }
    const saved = await rpc<boolean>('telegram_alert_config_setup', {
      p_bot_token: botToken,
      p_owner_chat_id: chatId,
    });
    if (saved !== true) {
      return json({ error: 'already configured or save failed' }, 409);
    }
    const testOk = await sendTelegram(
      { bot_token: botToken, owner_chat_id: chatId },
      '✅ تنبيهات Amir Shop مفعّلة — ستصلك رسالة عند كل طلب جديد أو إثبات دفع.',
    );
    return json({ saved: true, telegram_test_sent: testOk }, 200);
  }

  // ---- Webhook notification ------------------------------------------
  const cfg = await loadConfig();
  if (!cfg) return json({ error: 'not configured' }, 503);

  let payload: { table?: string; record?: Record<string, unknown> } = {};
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'bad json' }, 400);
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

  const ok = await sendTelegram(cfg, lines.join('\n'));
  if (!ok) return json({ error: 'telegram send failed' }, 502);
  return json({ ok: true }, 200);
});
