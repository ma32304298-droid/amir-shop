import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Session state for storefront gating: packages and prices are shown
 * only to signed-in customers (owner decision, 2026-12-21).
 * `loading` stays true until the first session check resolves so
 * guests never flash prices and members never flash the login gate.
 */
export function useSession() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession()
      .then(({ data }) => {
        if (!alive) return;
        setUserId(data.session?.user?.id ?? null);
        setLoading(false);
      })
      .catch(() => { if (alive) setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      setUserId(session?.user?.id ?? null);
      setLoading(false);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  return { userId, isMember: Boolean(userId), loading };
}
