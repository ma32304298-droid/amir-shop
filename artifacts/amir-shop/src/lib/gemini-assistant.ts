/**
 * Optional Gemini upgrade for the store assistant.
 * The built-in assistant stays authoritative for prices/orders/payment.
 * Gemini (via our own /api/assistant server function, key hidden server-side)
 * only answers general questions the built-in assistant could not match.
 * Any failure — no key, quota exhausted, offline — returns null and the
 * built-in answer is shown instead.
 */

const SENSITIVE =
  /(\b\d{7,}\b|[\w.+-]+@[\w-]+\.[\w.]+|كلمة\s*المرور|password|رمز\s*التحقق|otp|بنكيلي|bankily|مصرفي|masrivi|سداد|sedad|بينانس|binance|إثبات|اثبات|تحويل|رقم\s*طلب|هاتف|بطاقة)/i;

/** Topics the built-in assistant already handles well — never send these out. */
const LOCAL_TOPICS = new Set([
  'price', 'payment', 'proof', 'tracking', 'paid-stuck', 'payment-trouble',
  'account', 'password', 'wallet', 'sensitive', 'product-search', 'games',
  'apps', 'offers', 'delivery-time', 'wrong-id', 'library', 'support',
  'refund', 'sections', 'clarify', 'handoff',
]);

export function shouldAskGemini(topic: string, confidence: number, question: string): boolean {
  if (LOCAL_TOPICS.has(topic)) return false;
  if (confidence >= 0.75) return false;
  if (!question.trim() || question.length > 500) return false;
  if (SENSITIVE.test(question)) return false;
  return true;
}

export async function askGemini(question: string): Promise<string | null> {
  try {
    const res = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
      signal: AbortSignal.timeout(14_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; text?: string };
    return data.ok && data.text ? data.text : null;
  } catch {
    return null;
  }
}
