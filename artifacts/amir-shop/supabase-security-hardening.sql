-- Amir Shop production RLS hardening (already applied to connected project).
begin;
drop policy if exists "Admin_Access_Games" on public.games;
drop policy if exists "Full_Access_Games" on public.games;
drop policy if exists "Full_Access_Packages" on public.packages;
drop policy if exists "Admin_Access_Packages" on public.packages;
drop policy if exists "Full_Access_Orders" on public.orders;
drop policy if exists "Full_Access_Payment_Proofs" on public.payment_proofs;
drop policy if exists "Full_Access_AppSettings" on public.app_settings;

drop policy if exists "Storefront reads active games" on public.games;
create policy "Storefront reads active games" on public.games for select to anon, authenticated using (active = true);
drop policy if exists "Storefront reads active packages" on public.packages;
create policy "Storefront reads active packages" on public.packages for select to anon, authenticated using (active = true);

drop policy if exists "Users create own orders" on public.orders;
create policy "Users create own orders" on public.orders for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending');
drop policy if exists "Users view own orders" on public.orders;
create policy "Users view own orders" on public.orders for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users add proofs" on public.payment_proofs;
create policy "Users add proofs" on public.payment_proofs for insert to authenticated
with check (exists (select 1 from public.orders o where o.id = payment_proofs.order_id and o.user_id = (select auth.uid())));
drop policy if exists "Users view own proofs" on public.payment_proofs;
create policy "Users view own proofs" on public.payment_proofs for select to authenticated
using (exists (select 1 from public.orders o where o.id = payment_proofs.order_id and o.user_id = (select auth.uid())));

drop policy if exists "Public read app settings" on public.app_settings;
create policy "Admins manage app settings" on public.app_settings for all to authenticated
using (exists (select 1 from public.profiles p where p.user_id = (select auth.uid()) and p.is_admin = true))
with check (exists (select 1 from public.profiles p where p.user_id = (select auth.uid()) and p.is_admin = true));

drop policy if exists "Storefront reads active payment methods" on public.payment_methods;
create policy "Storefront reads active payment methods" on public.payment_methods for select to anon, authenticated using (active = true);
drop policy if exists "Storefront reads active payment accounts" on public.payment_accounts;
create policy "Storefront reads active payment accounts" on public.payment_accounts for select to anon, authenticated using (is_active = true);

drop policy if exists "Allow_Public_Reads" on storage.objects;
drop policy if exists "Allow_Public_Uploads" on storage.objects;
drop policy if exists "Users upload payment proofs" on storage.objects;
drop policy if exists "Users view own payment proofs" on storage.objects;
drop policy if exists "Users upload own payment proofs" on storage.objects;
create policy "Users upload own payment proofs" on storage.objects for insert to authenticated
with check (bucket_id = 'payment-proofs' and (select auth.uid())::text = (storage.foldername(name))[1]);
create policy "Users view own payment proofs" on storage.objects for select to authenticated
using (bucket_id = 'payment-proofs' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users update safe profile fields" on public.profiles for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.profiles from authenticated;
grant update (display_name, phone) on public.profiles to authenticated;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images" on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images');
commit;
