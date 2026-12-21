-- Fix catalog orders for ordinary customers.
--
-- The freshness guard read catalog_products with SELECT ... FOR SHARE while
-- running as the invoker. Under row-level security, a locking read must also
-- satisfy an UPDATE policy. Customers may read active catalog products but
-- intentionally may not update them (only admins may), so the locking read
-- returned no row and every customer catalog order was rejected as stale.
--
-- The order price snapshot trigger independently re-reads and freezes the
-- product price in the same transaction. Removing this lock therefore keeps
-- the seven-day freshness check intact without granting customers any write
-- access to the catalog.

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
   where cp.id = new.catalog_product_id;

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
