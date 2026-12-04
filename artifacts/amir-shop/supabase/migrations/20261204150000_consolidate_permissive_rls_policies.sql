-- Consolidate permissive policies without widening any user-facing access.
-- Admin SELECT is combined with the existing storefront/owner SELECT policy so
-- each role/action has one permissive policy. Admin writes remain admin-only.
-- Keep public storefront SELECT limited to active catalog rows.

-- Games: anon can read active; authenticated can read active or admin-owned rows.
drop policy if exists "Admins can manage games" on public.games;
drop policy if exists "Storefront reads active games" on public.games;
create policy "Anon reads active games" on public.games for select to anon using (active is true);
create policy "Authenticated reads active games or admin" on public.games for select to authenticated using (active is true or (select private.is_admin()));
create policy "Admins insert games" on public.games for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update games" on public.games for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete games" on public.games for delete to authenticated using ((select private.is_admin()));

-- Orders: owner/admin SELECT; owner may only insert pending orders; admin-only updates/deletes.
drop policy if exists "Admins can manage orders" on public.orders;
drop policy if exists "Users create own orders" on public.orders;
drop policy if exists "Users view own orders" on public.orders;
create policy "Owners or admins read orders" on public.orders for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Owners create pending or admins insert orders" on public.orders for insert to authenticated with check ((user_id = (select auth.uid()) and status = 'pending') or (select private.is_admin()));
create policy "Admins update orders" on public.orders for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete orders" on public.orders for delete to authenticated using ((select private.is_admin()));

-- Packages: anon sees active offers; authenticated sees active offers or all as admin.
drop policy if exists "Admins can manage packages" on public.packages;
drop policy if exists "Storefront reads active packages" on public.packages;
create policy "Anon reads active packages" on public.packages for select to anon using (active is true);
create policy "Authenticated reads active packages or admin" on public.packages for select to authenticated using (active is true or (select private.is_admin()));
create policy "Admins insert packages" on public.packages for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update packages" on public.packages for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete packages" on public.packages for delete to authenticated using ((select private.is_admin()));

-- Payment accounts: only active destination records visible to storefront; admins can inspect/manage all.
drop policy if exists "Admins can manage payment accounts" on public.payment_accounts;
drop policy if exists "Storefront reads active payment accounts" on public.payment_accounts;
create policy "Anon reads active payment accounts" on public.payment_accounts for select to anon using (is_active is true);
create policy "Authenticated reads active payment accounts or admin" on public.payment_accounts for select to authenticated using (is_active is true or (select private.is_admin()));
create policy "Admins insert payment accounts" on public.payment_accounts for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update payment accounts" on public.payment_accounts for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete payment accounts" on public.payment_accounts for delete to authenticated using ((select private.is_admin()));

-- Payment methods: only active methods visible to storefront; admin can inspect/manage all.
drop policy if exists "Admins can manage payment methods" on public.payment_methods;
drop policy if exists "Storefront reads active payment methods" on public.payment_methods;
create policy "Anon reads active payment methods" on public.payment_methods for select to anon using (active is true);
create policy "Authenticated reads active payment methods or admin" on public.payment_methods for select to authenticated using (active is true or (select private.is_admin()));
create policy "Admins insert payment methods" on public.payment_methods for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update payment methods" on public.payment_methods for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete payment methods" on public.payment_methods for delete to authenticated using ((select private.is_admin()));

-- Payment proofs: owner/admin SELECT and owner/admin INSERT; admin-only updates/deletes.
drop policy if exists "Admins can manage payment proofs" on public.payment_proofs;
drop policy if exists "Users add proofs" on public.payment_proofs;
drop policy if exists "Users view own proofs" on public.payment_proofs;
create policy "Owners or admins read payment proofs" on public.payment_proofs for select to authenticated using (
  (select private.is_admin()) or exists (
    select 1 from public.orders o where o.id = payment_proofs.order_id and o.user_id = (select auth.uid())
  )
);
create policy "Owners add own proofs or admins" on public.payment_proofs for insert to authenticated with check (
  (select private.is_admin()) or exists (
    select 1 from public.orders o where o.id = payment_proofs.order_id and o.user_id = (select auth.uid())
  )
);
create policy "Admins update payment proofs" on public.payment_proofs for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete payment proofs" on public.payment_proofs for delete to authenticated using ((select private.is_admin()));

-- Profiles: one SELECT and UPDATE policy per authenticated role/action, preserving
-- owner-scoped read/update and admin access. Column-level grants continue to limit
-- self-service updates to display_name and phone; role/is_admin are not client writable.
drop policy if exists "Admins can manage profiles" on public.profiles;
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users update safe profile fields" on public.profiles;
create policy "Owners or admins read profiles" on public.profiles for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Owners update own profile or admins" on public.profiles for update to authenticated using (user_id = (select auth.uid()) or (select private.is_admin())) with check (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Admins insert profiles" on public.profiles for insert to authenticated with check ((select private.is_admin()));
create policy "Admins delete profiles" on public.profiles for delete to authenticated using ((select private.is_admin()));

-- Do not grant new table privileges here. This migration only changes policy
-- composition; existing column/table grants remain the source of SQL privilege.
