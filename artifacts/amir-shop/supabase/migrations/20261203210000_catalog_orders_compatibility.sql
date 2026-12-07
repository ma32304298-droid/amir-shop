-- Backward-compatible order support for the general digital catalog.
-- Existing game/package orders retain their IDs, totals and historical behavior.

alter table public.orders
  alter column game_id drop not null,
  alter column package_id drop not null,
  alter column customer_identifier drop not null,
  add column catalog_product_id bigint references public.catalog_products(id) on delete restrict,
  add column product_name_snapshot text,
  add column product_category_snapshot text,
  add column product_brand_snapshot text,
  add column product_source_price_usd_snapshot numeric(12,4),
  add column product_region_snapshot text,
  add column product_platform_snapshot text,
  add column fulfillment_method_snapshot text;

alter table public.orders
  add constraint orders_purchase_source_check
  check (
    (catalog_product_id is null and game_id is not null and package_id is not null)
    or
    (catalog_product_id is not null and game_id is null and package_id is null)
  ),
  add constraint orders_catalog_snapshot_check
  check (
    catalog_product_id is null
    or (
      product_name_snapshot is not null
      and product_category_snapshot is not null
      and product_source_price_usd_snapshot is not null
      and fulfillment_method_snapshot is not null
    )
  );

create index if not exists orders_catalog_product_id_idx
  on public.orders (catalog_product_id)
  where catalog_product_id is not null;

-- Prices and catalog identity are derived and frozen by PostgreSQL.
-- Browser-supplied totals and snapshot fields are never trusted.
create or replace function public.enforce_order_price_snapshot()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $order_snapshot$
declare
  v_price numeric;
  v_name text;
  v_category text;
  v_brand text;
  v_source_price_usd numeric(12,4);
  v_region text;
  v_platform text;
  v_fulfillment_method text;
  v_customer_input_type text;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null or new.user_id is distinct from auth.uid() then
      raise exception 'Order owner must match the authenticated user';
    end if;

    if new.quantity is null or new.quantity < 1 then
      raise exception 'Order quantity must be at least one';
    end if;

    if new.catalog_product_id is not null then
      if new.game_id is not null or new.package_id is not null then
        raise exception 'Catalog orders cannot reference a legacy game or package';
      end if;

      select
        cp.price_mru,
        cp.name,
        cp.category,
        cp.brand,
        cp.source_price_usd,
        cp.region,
        cp.platform,
        cp.fulfillment_method,
        cp.customer_input_type
      into
        v_price,
        v_name,
        v_category,
        v_brand,
        v_source_price_usd,
        v_region,
        v_platform,
        v_fulfillment_method,
        v_customer_input_type
      from public.catalog_products cp
      where cp.id = new.catalog_product_id
        and cp.active is true
        and cp.source_verified_at is not null
        and cp.price_mru > 0
      for share;

      if not found then
        raise exception 'Catalog product is unavailable or has no verified price';
      end if;

      if v_customer_input_type = 'none' then
        if nullif(btrim(coalesce(new.customer_identifier, '')), '') is not null then
          raise exception 'This product does not accept a customer identifier';
        end if;
        new.customer_identifier := null;
      else
        if nullif(btrim(coalesce(new.customer_identifier, '')), '') is null then
          raise exception 'A customer identifier is required for this product';
        end if;
        new.customer_identifier := btrim(new.customer_identifier);
      end if;

      new.game_id := null;
      new.package_id := null;
      new.product_name_snapshot := v_name;
      new.product_category_snapshot := v_category;
      new.product_brand_snapshot := v_brand;
      new.product_source_price_usd_snapshot := v_source_price_usd;
      new.product_region_snapshot := v_region;
      new.product_platform_snapshot := v_platform;
      new.fulfillment_method_snapshot := v_fulfillment_method;
    else
      if new.game_id is null or new.package_id is null then
        raise exception 'A legacy game order requires both game and package';
      end if;

      select p.price
        into v_price
        from public.packages p
        join public.games g on g.id = p.game_id
       where p.id = new.package_id
         and p.game_id = new.game_id
         and p.active is true
         and g.active is true
         and p.currency = 'MRU'
         and p.price is not null
         and p.price > 0
         and p.price = trunc(p.price)
       for share of p, g;

      if not found then
        raise exception 'Selected package is unavailable or has no approved MRU price';
      end if;
    end if;

    new.total_amount := v_price * new.quantity;
    new.currency := 'MRU';
    new.status := 'pending';
    return new;
  end if;

  -- Preserve all commercial identity, customer destination and price snapshots.
  if new.user_id is distinct from old.user_id
     or new.game_id is distinct from old.game_id
     or new.package_id is distinct from old.package_id
     or new.catalog_product_id is distinct from old.catalog_product_id
     or new.customer_identifier is distinct from old.customer_identifier
     or new.quantity is distinct from old.quantity
     or new.total_amount is distinct from old.total_amount
     or new.currency is distinct from old.currency
     or new.product_name_snapshot is distinct from old.product_name_snapshot
     or new.product_category_snapshot is distinct from old.product_category_snapshot
     or new.product_brand_snapshot is distinct from old.product_brand_snapshot
     or new.product_source_price_usd_snapshot is distinct from old.product_source_price_usd_snapshot
     or new.product_region_snapshot is distinct from old.product_region_snapshot
     or new.product_platform_snapshot is distinct from old.product_platform_snapshot
     or new.fulfillment_method_snapshot is distinct from old.fulfillment_method_snapshot then
    raise exception 'Order product, destination and price snapshot cannot be changed';
  end if;

  return new;
end;
$order_snapshot$;

revoke all on function public.enforce_order_price_snapshot() from public, anon, authenticated;

drop trigger if exists enforce_order_price_snapshot on public.orders;
create trigger enforce_order_price_snapshot
before insert or update on public.orders
for each row execute function public.enforce_order_price_snapshot();

comment on column public.orders.catalog_product_id is
  'Nullable catalog-product reference; legacy game/package orders keep their existing references.';
comment on column public.orders.product_name_snapshot is
  'Immutable product name captured when the order is created.';
comment on column public.orders.product_source_price_usd_snapshot is
  'Immutable source USD price captured when the order is created; total_amount is derived from generated MRU price.';
