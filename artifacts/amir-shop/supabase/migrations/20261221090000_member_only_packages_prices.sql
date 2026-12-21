-- Owner decision (2026-12-21): packages and prices are for signed-in
-- customers only. Guests still see sections/games and official artwork
-- (games stay anon-readable), but cannot read packages or catalog
-- products (which carry prices) through the API either.
-- Orders and admin paths are unaffected: they already run as
-- authenticated users, and admin policies stay as they are.

drop policy if exists "Anon reads active packages" on public.packages;
drop policy if exists "Storefront reads active packages" on public.packages;
revoke select on public.packages from anon;

drop policy if exists "Public can read active catalog products" on public.catalog_products;
create policy "Members read active catalog products"
  on public.catalog_products for select
  to authenticated
  using (active is true or (select private.is_admin()));
revoke select on public.catalog_products from anon;

drop policy if exists "Members read active packages" on public.packages;
create policy "Members read active packages"
  on public.packages for select
  to authenticated
  using (active is true or (select private.is_admin()));
