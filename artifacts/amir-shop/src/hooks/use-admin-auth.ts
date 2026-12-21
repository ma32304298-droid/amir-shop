import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';

export function useAdminAuth() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    let alive = true;
    const verify = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (alive) setLocation('/admin');
        return;
      }
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('is_admin, role, is_banned')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!alive) return;
      if (error || profile?.is_banned || !(profile?.is_admin || profile?.role === 'admin')) {
        await supabase.auth.signOut();
        setLocation('/admin');
      }
    };
    verify();
    // Idle timeout: an unattended admin session signs itself out.
    const IDLE_MS = 30 * 60 * 1000;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    const armIdle = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(async () => {
        await supabase.auth.signOut();
        if (alive) setLocation('/admin');
      }, IDLE_MS);
    };
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, armIdle, { passive: true }));
    armIdle();
    return () => {
      alive = false;
      if (idleTimer) clearTimeout(idleTimer);
      events.forEach((e) => window.removeEventListener(e, armIdle));
    };
  }, [setLocation]);

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) return false;
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_admin, role, is_banned')
      .eq('user_id', data.user.id)
      .maybeSingle();
    if (profileError || profile?.is_banned || !(profile?.is_admin || profile?.role === 'admin')) {
      await supabase.auth.signOut();
      return false;
    }
    return true;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setLocation('/admin');
  };

  return { login, logout };
}
