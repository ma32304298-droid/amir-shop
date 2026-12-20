\set ON_ERROR_STOP on

-- Integration-only users, products, proof files and codes. This script runs
-- exclusively against the isolated CI Supabase database after db reset.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated',
   'ci-customer@example.invalid', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"display_name":"CI Customer"}'::jsonb, now(), now()),
  ('22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated',
   'ci-admin@example.invalid', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"display_name":"CI Admin"}'::jsonb, now(), now())
on conflict (id) do nothing;

update public.profiles
   set is_admin = true, role = 'admin'
 where user_id = '22222222-2222-2222-2222-222222222222';

do $$
declare
  v_active_count integer;
begin
  select count(*) into v_active_count
    from public.games
   where active is true
     and lower(btrim(name)) in ('pubg mobile', 'free fire', 'efootball', 'fc mobile', 'ea fc mobile');
  if v_active_count < 1 then
    raise exception 'At least one approved game brand must be available for storefront fixtures';
  end if;

  begin
    insert into public.games (name, active) values ('Roblox', true);
    raise exception 'Approved-game scope guard allowed an unapproved active game';
  exception when others then
    if sqlerrm = 'Approved-game scope guard allowed an unapproved active game'
       or sqlerrm not like 'This game is outside Amir Shop approved game scope%' then
      raise;
    end if;
  end;

  begin
    insert into public.catalog_products
      (slug, name, category, brand, description, source_url, source_price_usd,
       region, platform, fulfillment_method, customer_input_type, source_verified_at, active)
    values ('ci-unapproved-game', 'CI Roblox top-up', 'game_topup', 'Roblox',
      'CI only', 'https://example.invalid/official-pricing', 1.00,
      'Global', 'Digital', 'manual', 'player_id', now(), true);
    raise exception 'Approved-game scope guard allowed an unapproved game product';
  exception when others then
    if sqlerrm = 'Approved-game scope guard allowed an unapproved game product'
       or sqlerrm not like 'This game product is outside Amir Shop approved game scope%' then
      raise;
    end if;
  end;
end;
$$;

do $$
begin
  if not exists (select 1 from public.profiles where user_id = '11111111-1111-1111-1111-111111111111' and is_admin is false and role = 'user') then
    raise exception 'Auth signup must create a default non-admin profile';
  end if;
  if not exists (select 1 from public.profiles where user_id = '22222222-2222-2222-2222-222222222222' and is_admin is true and role = 'admin') then
    raise exception 'CI admin fixture must be provisioned correctly';
  end if;
end;
$$;

insert into public.packages (game_id, name, amount, price, active, price_usd, currency, description, sort_order, product_type)
select g.id, 'CI Test Package', 'test', 50, true, 1.00, 'MRU', 'CI only', 999, 'currency'
from public.games g
where g.name = 'PUBG Mobile'
on conflict (game_id, name, product_type) do update
set price = 50, price_usd = 1.00, currency = 'MRU', active = true;

insert into public.payment_accounts (payment_method_id, account_name, account_number, is_active)
select pm.id, 'CI Test Receiver', 'CI-ONLY-NOT-REAL', true
from public.payment_methods pm
where pm.code = 'bankily';

do $$
declare
  v_package jsonb;
begin
  select jsonb_build_object(
    'game_id', g.id, 'game_active', g.active,
    'package_game_id', p.game_id, 'package_active', p.active,
    'currency', p.currency, 'price', p.price, 'price_is_integer', p.price = trunc(p.price)
  ) into v_package
  from public.games g
  join public.packages p on p.game_id = g.id
  where g.name = 'PUBG Mobile' and p.name = 'CI Test Package';
  if v_package is null
     or v_package ->> 'game_active' <> 'true'
     or v_package ->> 'package_active' <> 'true'
     or v_package ->> 'currency' <> 'MRU'
     or v_package ->> 'price' <> '50'
     or v_package ->> 'price_is_integer' <> 'true' then
    raise exception 'CI package fixture must be active, MRU-priced and integer-valued: %', v_package;
  end if;
end;
$$;

-- A customer tries to forge the amount, currency and initial status. The
-- before-insert order trigger must replace them with the package's MRU price.
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

do $$
declare
  v_visible integer;
begin
  select count(*) into v_visible
  from public.games g
  join public.packages p on p.game_id = g.id
  where g.name = 'PUBG Mobile' and g.active is true
    and p.name = 'CI Test Package' and p.active is true
    and p.currency = 'MRU' and p.price = 50 and p.price = trunc(p.price);
  if v_visible <> 1 then
    raise exception 'Authenticated storefront role cannot see the approved active package through RLS (count=%)', v_visible;
  end if;
end;
$$;

do $$
declare
  v_rows integer;
begin
  begin
    update public.profiles set is_admin = true, role = 'admin'
     where user_id = '11111111-1111-1111-1111-111111111111';
    get diagnostics v_rows = row_count;
    if v_rows > 0 then
      raise exception 'Customer self-promotion was not blocked';
    end if;
  exception when insufficient_privilege then
    raise notice 'Profile self-promotion correctly blocked by column grants';
  end;
end;
$$;

update public.profiles
   set display_name = 'CI Customer Updated', phone = '+22200000000'
 where user_id = '11111111-1111-1111-1111-111111111111';

insert into public.orders (user_id, game_id, package_id, customer_identifier, quantity, total_amount, currency, status)
select '11111111-1111-1111-1111-111111111111', p.game_id, p.id, 'CI_LEGACY_ORDER', 2, 1, 'USD', 'completed'
from public.packages p
where p.name = 'CI Test Package'
  and p.game_id = (select id from public.games where name = 'PUBG Mobile')
returning id \gset ci_legacy_order_

reset role;

do $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where customer_identifier = 'CI_LEGACY_ORDER';
  if not found or v_order.total_amount <> 100 or v_order.currency <> 'MRU' or v_order.status <> 'pending' then
    raise exception 'Server-side order price/status snapshot failed: %', row_to_json(v_order);
  end if;
end;
$$;

insert into storage.objects (id, bucket_id, name, owner, owner_id, metadata, is_delete_marker, is_versioned, created_at, updated_at)
select gen_random_uuid(), 'payment-proofs',
       '11111111-1111-1111-1111-111111111111/' || o.id::text || '/ci-proof.png',
       '11111111-1111-1111-1111-111111111111'::uuid,
       '11111111-1111-1111-1111-111111111111',
       '{"mimetype":"image/png","size":128}'::jsonb,
       false, false, now(), now()
from public.orders o
where o.customer_identifier = 'CI_LEGACY_ORDER';

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

insert into public.payment_proofs (order_id, payment_method_id, amount, proof_url, status)
select o.id, pm.id, o.total_amount,
       '11111111-1111-1111-1111-111111111111/' || o.id::text || '/ci-proof.png',
       'pending'
from public.orders o
join public.payment_methods pm on pm.code = 'bankily'
where o.customer_identifier = 'CI_LEGACY_ORDER';

do $$
declare
  v_rows integer;
begin
  update public.payment_proofs set status = 'approved'
   where order_id = (select id from public.orders where customer_identifier = 'CI_LEGACY_ORDER');
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    raise exception 'Customer must not be able to approve their own payment proof';
  end if;
end;
$$;

reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);

update public.payment_proofs
   set status = 'approved', admin_note = 'CI proof review'
 where order_id = (select id from public.orders where customer_identifier = 'CI_LEGACY_ORDER');

reset role;

do $$
begin
  if not exists (select 1 from public.orders where customer_identifier = 'CI_LEGACY_ORDER' and status = 'paid') then
    raise exception 'Admin payment-proof approval must transition the order to paid';
  end if;
end;
$$;

insert into public.catalog_products (slug, name, category, brand, description, source_url, source_price_usd, region, platform, fulfillment_method, customer_input_type, source_verified_at, active)
values ('ci-test-code', 'CI Test Digital Code', 'digital_code', 'CI Test', 'CI only',
        'https://example.invalid/official-pricing', 1.00, 'Global', 'Digital',
        'digital_code', 'none', now(), true)
on conflict (slug) do update
set source_price_usd = 1.00, source_verified_at = now(), active = true;

set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);

insert into public.digital_inventory_keys (catalog_product_id, key_value, key_fingerprint, status)
select cp.id, 'CI-TEST-ONLY-KEY-123',
       encode(extensions.digest('CI-TEST-ONLY-KEY-123', 'sha256'), 'hex'),
       'available'
from public.catalog_products cp
where cp.slug = 'ci-test-code'
on conflict (catalog_product_id, key_fingerprint) do nothing;

reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

insert into public.orders (user_id, catalog_product_id, customer_identifier, quantity, total_amount, currency, status)
select '11111111-1111-1111-1111-111111111111', cp.id, null, 1, 0, 'USD', 'completed'
from public.catalog_products cp
where cp.slug = 'ci-test-code'
returning id \gset ci_catalog_order_

reset role;

insert into storage.objects (id, bucket_id, name, owner, owner_id, metadata, is_delete_marker, is_versioned, created_at, updated_at)
select gen_random_uuid(), 'payment-proofs',
       '11111111-1111-1111-1111-111111111111/' || o.id::text || '/ci-catalog-proof.png',
       '11111111-1111-1111-1111-111111111111'::uuid,
       '11111111-1111-1111-1111-111111111111',
       '{"mimetype":"image/png","size":128}'::jsonb,
       false, false, now(), now()
from public.orders o
join public.catalog_products cp on cp.id = o.catalog_product_id
where cp.slug = 'ci-test-code';

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

insert into public.payment_proofs (order_id, payment_method_id, amount, proof_url, status)
select o.id, pm.id, o.total_amount,
       '11111111-1111-1111-1111-111111111111/' || o.id::text || '/ci-catalog-proof.png',
       'pending'
from public.orders o
join public.catalog_products cp on cp.id = o.catalog_product_id
join public.payment_methods pm on pm.code = 'bankily'
where cp.slug = 'ci-test-code';

reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);

update public.payment_proofs
   set status = 'approved', admin_note = 'CI catalog proof review'
 where order_id = (
   select o.id from public.orders o
   join public.catalog_products cp on cp.id = o.catalog_product_id
   where cp.slug = 'ci-test-code'
 );

do $$
declare
  v_result jsonb;
  v_order_id bigint;
begin
  select o.id into v_order_id
    from public.orders o
    join public.catalog_products cp on cp.id = o.catalog_product_id
   where cp.slug = 'ci-test-code'
     and o.user_id = '11111111-1111-1111-1111-111111111111';

  if not exists (select 1 from public.orders where id = v_order_id and status = 'paid') then
    raise exception 'Catalog proof approval must transition the order to paid';
  end if;

  v_result := public.admin_fulfill_digital_code_order(v_order_id);
  if v_result ->> 'status' <> 'delivered' or v_result ->> 'key_count' <> '1' then
    raise exception 'Digital code fulfillment did not return expected safe result: %', v_result;
  end if;
  if v_result ? 'delivery_payload' or v_result::text like '%CI-TEST-ONLY-KEY-123%' then
    raise exception 'Fulfillment RPC leaked plaintext key material';
  end if;

  v_result := public.admin_fulfill_digital_code_order(v_order_id);
  if v_result ->> 'status' <> 'already_delivered' then
    raise exception 'Digital code fulfillment must be idempotent: %', v_result;
  end if;

  if not exists (select 1 from public.orders where id = v_order_id and status = 'completed') then
    raise exception 'Delivered catalog order must transition to completed';
  end if;
  if not exists (select 1 from public.digital_inventory_keys where order_id = v_order_id and status = 'sold') then
    raise exception 'Fulfillment must atomically mark inventory sold';
  end if;
end;
$$;

reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

do $$
declare
  v_payload text;
  v_inventory_count integer;
  v_order_id bigint;
begin
  select o.id into v_order_id
    from public.orders o
    join public.catalog_products cp on cp.id = o.catalog_product_id
   where cp.slug = 'ci-test-code'
     and o.user_id = '11111111-1111-1111-1111-111111111111';

  select delivery_payload into v_payload
    from public.order_deliveries
   where order_id = v_order_id and status = 'delivered';

  if v_payload <> 'CI-TEST-ONLY-KEY-123' then
    raise exception 'Customer must be able to read their own delivered code';
  end if;

  select count(*) into v_inventory_count from public.digital_inventory_keys;
  if v_inventory_count <> 0 then
    raise exception 'Customer must not be able to read private inventory stock';
  end if;
end;
$$;

reset role;
select 'Order price, proof ownership/review, private inventory, paid gate, delivery and idempotency all passed' as integration_result;
