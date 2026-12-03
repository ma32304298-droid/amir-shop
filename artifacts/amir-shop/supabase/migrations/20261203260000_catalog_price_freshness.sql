-- Require recently checked official/authorized source pricing.
-- Seven-day freshness is enforced both at publication and at order creation.
create or replace function public.guard_catalog_product_freshness()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $catalog_freshness$
begin
  if new.source_verified_at is not null and new.source_verified_at > now() then
    raise exception 'Source verification timestamp cannot be in the future';
  end if;

  if new.active is true and (
    new.source_verified_at is null
    or new.source_verified_at < now() - interval '7 days'
  ) then
    raise exception 'Catalog product price verification is stale or expired';
  end if;

  return new;
end;
$catalog_freshness$;

revoke all on function public.guard_catalog_product_freshness() from public, anon, authenticated;

drop trigger if exists guard_catalog_product_freshness on public.catalog_products;
create trigger guard_catalog_product_freshness
before insert or update on public.catalog_products
for each row execute function public.guard_catalog_product_freshness();

-- The storefront query is not a security boundary. Enforce freshness again
-- inside PostgreSQL before any catalog order can be inserted.
create or replace function public.guard_catalog_order_price_freshness()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $catalog_order_freshness$
declare
  v_verified_at timestamptz;
  v_active boolean;
begin
  if new.catalog_product_id is null then
    return new;
  end if;

  select cp.source_verified_at, cp.active
    into v_verified_at, v_active
    from public.catalog_products cp
   where cp.id = new.catalog_product_id
   for share;

  if not found or v_active is not true
     or v_verified_at is null
     or v_verified_at > now()
     or v_verified_at < now() - interval '7 days' then
    raise exception 'Catalog product price verification is stale or expired';
  end if;

  return new;
end;
$catalog_order_freshness$;

revoke all on function public.guard_catalog_order_price_freshness() from public, anon, authenticated;

drop trigger if exists a_guard_catalog_order_price_freshness on public.orders;
create trigger a_guard_catalog_order_price_freshness
before insert on public.orders
for each row execute function public.guard_catalog_order_price_freshness();

comment on function public.guard_catalog_product_freshness() is
  'Requires active catalog products to have a non-future source verification timestamp no older than seven days.';
comment on function public.guard_catalog_order_price_freshness() is
  'Blocks catalog orders if the official/authorized source price verification is older than seven days.';
