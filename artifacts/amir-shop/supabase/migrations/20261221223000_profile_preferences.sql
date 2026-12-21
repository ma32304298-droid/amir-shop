-- Account settings preferences (2026-12-21): real, owner-editable settings.
-- notify_order_updates: customer opt-in for order-status notifications.
-- preferred_language: ar/en/fr, applied by the storefront on sign-in.
alter table public.profiles
  add column if not exists notify_order_updates boolean not null default true,
  add column if not exists preferred_language text not null default 'ar'
    check (preferred_language in ('ar', 'en', 'fr'));

-- Owners may update only their safe settings columns (existing RLS policy
-- "Owners update own profile or admins" already restricts rows to the owner).
revoke update on public.profiles from public, anon, authenticated;
grant update (display_name, phone, notify_order_updates, preferred_language)
  on public.profiles to authenticated;
