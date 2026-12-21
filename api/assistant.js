// Amir Shop — Gemini free-tier assistant proxy (Vercel Function).
// The GEMINI_API_KEY lives ONLY in Vercel environment variables (server side).
// It is never sent to the browser. If the key is missing, quota is exhausted
// (429), or anything fails, we return { ok:false } and the client falls back
// to the built-in in-browser assistant.
//
// Privacy: Google may use free-tier content to improve its products, so this
// endpoint only accepts short general questions. Anything that looks like
// personal/payment data is rejected before it can leave our server.

const SENSITIVE_PATTERNS = [
  /\b\d{7,}\b/, // long digit runs: phones, order numbers, IDs, card numbers
  /[\w.+-]+@[\w-]+\.[\w.]+/, // email addresses
  /(كلمة\s*المرور|كلمه\s*المرور|password|رمز\s*التحقق|otp|بنكيلي|bankily|مصرفي|masrivi|سداد|sedad|بينانس|binance|إثبات|اثبات|تحويل|حوالة|رقم\s*طلب|طلب\s*رقم|هاتف|جواز|بطاقة|حساب\s*استقبال)/i,
];

const SYSTEM_PROMPT = [
  'أنت مساعد عام في متجر Amir Shop، متجر موريتاني لشحن الألعاب والاشتراكات الرقمية.',
  'أجب بالعربية باختصار وود.',
  'ممنوع منعاً باتاً اختراع أسعار أو باقات أو أرصدة أو مواعيد تنفيذ أو سياسات استرداد.',
  'إذا سُئلت عن سعر أو طلب أو دفع أو حساب، قل إن الأسعار والباقات تظهر للمسجلين داخل أقسام المتجر، ووجّه المستخدم لتسجيل الدخول أو صفحة الدعم، ولا تخمّن أي رقم.',
  'لا تطلب أبداً كلمة مرور أو رمز تحقق أو بيانات دفع.',
].join('\n');

const hits = new Map(); // ip -> timestamps (best-effort, per instance)
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, reason: 'method' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(200).json({ ok: false, reason: 'disabled' });

  const ip = String(req.headers['x-forwarded-for'] ?? 'unknown').split(',')[0].trim();
  if (rateLimited(ip)) return res.status(200).json({ ok: false, reason: 'rate' });

  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question || question.length > 500) return res.status(200).json({ ok: false, reason: 'length' });
  if (SENSITIVE_PATTERNS.some((p) => p.test(question))) {
    return res.status(200).json({ ok: false, reason: 'sensitive' });
  }

  // Model fallback chain: free-tier availability varies per key/project.
  const models = [...new Set([
    process.env.GEMINI_MODEL,
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash-lite',
    'gemini-flash-latest',
  ].filter(Boolean))];
  let lastReason = 'error';
  for (const model of models) {
    try {
      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: question }] }],
            generationConfig: { maxOutputTokens: 400, temperature: 0.4 },
          }),
          signal: AbortSignal.timeout(12_000),
        },
      );
      if (!upstream.ok) { lastReason = `upstream-${upstream.status}`; continue; }
      const data = await upstream.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
      if (!text) { lastReason = 'empty'; continue; }
      return res.status(200).json({ ok: true, text: text.slice(0, 1500), model });
    } catch {
      lastReason = 'error';
    }
  }
  return res.status(200).json({ ok: false, reason: lastReason });
}
