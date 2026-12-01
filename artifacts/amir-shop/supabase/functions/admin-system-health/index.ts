import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "no-store",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!url || !anonKey || !authHeader?.startsWith("Bearer ")) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });
  }

  const headers = { apikey: anonKey, Authorization: authHeader };
  const userResponse = await fetch(`${url}/auth/v1/user`, { headers });
  if (!userResponse.ok) return Response.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });
  const user = await userResponse.json();
  if (!user?.id) return Response.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });

  const profileResponse = await fetch(
    `${url}/rest/v1/profiles?select=is_admin&user_id=eq.${encodeURIComponent(user.id)}&limit=1`,
    { headers },
  );
  if (!profileResponse.ok) return Response.json({ error: "Forbidden" }, { status: 403, headers: corsHeaders });
  const profiles = await profileResponse.json();
  if (profiles?.[0]?.is_admin !== true) return Response.json({ error: "Forbidden" }, { status: 403, headers: corsHeaders });

  const checks: Record<string, string> = {
    games: "games?select=id",
    active_mru_packages: "packages?select=id&active=eq.true&currency=eq.MRU",
    active_payment_methods: "payment_methods?select=id&active=eq.true",
    active_receiving_accounts: "payment_accounts?select=id&is_active=eq.true",
    total_orders: "orders?select=id",
    pending_orders: "orders?select=id&status=eq.pending",
    pending_payment_proofs: "payment_proofs?select=id&status=eq.pending",
    customers: "profiles?select=user_id",
  };

  const counts: Record<string, number | null> = {};
  const errors: string[] = [];
  await Promise.all(Object.entries(checks).map(async ([key, path]) => {
    try {
      const response = await fetch(`${url}/rest/v1/${path}`, {
        method: "HEAD",
        headers: { ...headers, Prefer: "count=exact" },
      });
      const match = response.headers.get("content-range")?.match(/\/(\d+)$/);
      counts[key] = response.ok && match ? Number(match[1]) : null;
      if (!response.ok) errors.push(key);
    } catch {
      counts[key] = null;
      errors.push(key);
    }
  }));

  const ready = (counts.active_mru_packages ?? 0) > 0
    && (counts.active_payment_methods ?? 0) > 0
    && (counts.active_receiving_accounts ?? 0) > 0;

  return Response.json({
    status: errors.length ? "partial" : "ok",
    checked_at: new Date().toISOString(),
    readiness: ready ? "checkout_configuration_present" : "owner_setup_required",
    counts,
    unavailable_checks: errors,
  }, { headers: corsHeaders });
});
