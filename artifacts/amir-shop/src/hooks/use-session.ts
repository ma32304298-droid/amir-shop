import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Session state for storefront gating: packages and prices are shown
 * only to signed-in customers (owner decision, 2026-12-21).
 * `loading` stays true until the first session check resolves so
 * guests never flash prices and members never flash the login gate.
 * `isAdmin` uses the same profile check as the admin area
 * (`profiles.is_admin` / `role = 'admin'`, never when banned) and
 * stays false for guests and customers, so admin-only links can be
 * shown only to a signed-in admin.
 */
export type SessionUser = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
};

export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    let sequence = 0;

    const applySession = (sessionUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null) => {
      const nextUserId = sessionUser?.id ?? null;
      const current = ++sequence;
      if (!alive) return;
      const meta = sessionUser?.user_metadata ?? {};
      const pick = (...keys: string[]) => {
        for (const key of keys) {
          const value = meta[key];
          if (typeof value === 'string' && value.trim()) return value.trim();
        }
        return null;
      };
      setUser(sessionUser ? {
        id: sessionUser.id,
        email: sessionUser.email ?? null,
        name: pick('full_name', 'name'),
        avatarUrl: pick('avatar_url', 'picture'),
      } : null);
      setLoading(false);
      // Hide admin-only UI until this exact user's profile is verified.
      setIsAdmin(false);
      if (!nextUserId) return;
      // Defer the profile query out of the auth-state callback.
      window.setTimeout(() => {
        if (!alive || current !== sequence) return;
        void (async () => {
          try {
            const { data: profile, error } = await supabase
              .from('profiles')
              .select('is_admin, role, is_banned')
              .eq('user_id', nextUserId)
              .maybeSingle();
            if (!alive || current !== sequence) return;
            setIsAdmin(
              !error &&
                !profile?.is_banned &&
                (profile?.is_admin === true || profile?.role === 'admin'),
            );
          } catch {
            if (alive && current === sequence) setIsAdmin(false);
          }
        })();
      }, 0);
    };

    supabase.auth.getSession()
      .then(({ data }) => applySession(data.session?.user ?? null))
      .catch(() => { if (alive) setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session?.user ?? null);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  return { user, userId: user?.id ?? null, isMember: Boolean(user), isAdmin, loading };
}
