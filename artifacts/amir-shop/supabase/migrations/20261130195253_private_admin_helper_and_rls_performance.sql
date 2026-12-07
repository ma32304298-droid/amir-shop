-- Centralize administrator checks in a non-exposed schema to avoid profiles RLS recursion.
create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.profiles p
     where p.user_id = (select auth.uid())
       and p.is_admin is true
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

alter policy "Admins manage app settings" on public.app_settings
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Admins can manage app settings" on public.app_settings;

alter policy "Admins can manage coupons" on public.coupons
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admins can manage games" on public.games
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Authenticated users can read games" on public.games;

alter policy "Admins can manage notifications" on public.notifications
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admins can manage orders" on public.orders
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admins can manage packages" on public.packages
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Authenticated users can read packages" on public.packages;

alter policy "Admins can manage payment accounts" on public.payment_accounts
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admins can manage payment methods" on public.payment_methods
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Read payment methods" on public.payment_methods;

alter policy "Admins can manage payment proofs" on public.payment_proofs
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admins can manage profiles" on public.profiles
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Users can view own profile" on public.profiles
  using (user_id = (select auth.uid()));
alter policy "Admins can manage settings" on public.settings
  using ((select private.is_admin())) with check ((select private.is_admin()));

create index if not exists payment_accounts_payment_method_id_idx on public.payment_accounts(payment_method_id);
create index if not exists payment_proofs_payment_method_id_idx on public.payment_proofs(payment_method_id);
