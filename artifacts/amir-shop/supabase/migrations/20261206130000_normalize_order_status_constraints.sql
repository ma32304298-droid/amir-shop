-- The live schema had two overlapping order-status CHECK constraints with
-- inconsistent allowed values. One permitted "rejected", the other did not,
-- which could make payment-proof rejection fail while synchronizing order state.
-- Normalize to one authoritative state set.

alter table public.orders
  drop constraint if exists orders_status_check,
  drop constraint if exists chk_order_status;

alter table public.orders
  add constraint orders_status_check
  check (status in ('pending', 'paid', 'processing', 'completed', 'rejected', 'cancelled'));

-- Match the database admin predicate to the app's role check, while preserving
-- the profile column-level grants that prevent users from self-promoting.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $admin_check$
  select exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid()
      and (p.is_admin is true or p.role = 'admin')
  );
$admin_check$;

revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

comment on constraint orders_status_check on public.orders is
  'Authoritative order status set; includes rejected so manual proof rejection can synchronize safely.';
