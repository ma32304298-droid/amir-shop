import { supabase } from '@/lib/supabase';

/** Append an audit entry for an admin action. Never throws into the UI flow. */
export async function logAdminAction(
  action: string,
  targetTable?: string,
  targetId?: string | number,
  details?: string,
): Promise<void> {
  try {
    await supabase.rpc('admin_log_action', {
      action_name: action,
      target_table_name: targetTable ?? null,
      target_id_value: targetId != null ? String(targetId) : null,
      details_text: details ?? null,
    });
  } catch {
    // Auditing must not break the admin action itself.
  }
}

/**
 * Re-confirm the admin's password before a sensitive action
 * (ban, coupon delete, price changes). Returns true only on success.
 */
export async function confirmAdminPassword(password: string): Promise<boolean> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email || !password) return false;
  const { error } = await supabase.auth.signInWithPassword({
    email: user.email,
    password,
  });
  return !error;
}
