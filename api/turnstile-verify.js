// Cloudflare Turnstile server-side verification (Vercel Function).
// TURNSTILE_SECRET_KEY lives ONLY in Vercel environment variables.
// If it is not set, Turnstile is explicitly disabled and verification
// passes, so login/signup are never broken by missing keys.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return res.status(200).json({ ok: true, disabled: true });

  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  if (!token) return res.status(200).json({ ok: false });

  try {
    const body = new URLSearchParams({ secret, response: token });
    const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    if (ip) body.set('remoteip', ip);
    const upstream = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(10_000),
    });
    const data = await upstream.json();
    return res.status(200).json({ ok: Boolean(data?.success) });
  } catch {
    return res.status(200).json({ ok: false });
  }
}
