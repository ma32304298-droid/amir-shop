-- Enforce authoritative MRU order totals in PostgreSQL.
-- This migration is intentionally additive: it does not rewrite historical orders.

create or replace function public.enforce_order_price_snapshot()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_price numeric;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null or new.user_id is distinct from auth.uid() then
      raise exception 'Order owner must match the authenticated user';
    end if;

    if new.quantity is null or new.quantity < 1 then
      raise exception 'Order quantity must be at least one';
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

    -- Never trust total_amount or currency supplied by the browser.
    new.total_amount := v_price * new.quantity;
    new.currency := 'MRU';
    new.status := 'pending';
    return new;
  end if;

  -- Preserve the immutable commercial snapshot on later status/admin updates.
  if new.user_id is distinct from old.user_id
     or new.game_id is distinct from old.game_id
     or new.package_id is distinct from old.package_id
     or new.quantity is distinct from old.quantity
     or new.total_amount is distinct from old.total_amount
     or new.currency is distinct from old.currency then
    raise exception 'Order price and product snapshot cannot be changed';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_order_price_snapshot() from public, anon, authenticated;

drop trigger if exists enforce_order_price_snapshot on public.orders;
create trigger enforce_order_price_snapshot
before insert or update on public.orders
for each row execute function public.enforce_order_price_snapshot();


create or replace function public.enforce_payment_proof_snapshot()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid;
  v_total numeric;
  v_order_status text;
begin
  select o.user_id, o.total_amount, o.status
    into v_user_id, v_total, v_order_status
    from public.orders o
   where o.id = new.order_id;

  if not found or v_user_id is distinct from auth.uid() then
    raise exception 'Payment proof must belong to the authenticated user order';
  end if;

  if v_order_status <> 'pending' then
    raise exception 'Payment proof can only be attached to a pending order';
  end if;

  -- The proof amount is also server-derived; the browser cannot under/overstate it.
  new.amount := v_total;
  new.status := 'pending';
  new.admin_note := null;
  return new;
end;
$$;

revoke all on function public.enforce_payment_proof_snapshot() from public, anon, authenticated;

drop trigger if exists enforce_payment_proof_snapshot on public.payment_proofs;
create trigger enforce_payment_proof_snapshot
before insert on public.payment_proofs
for each row execute function public.enforce_payment_proof_snapshot();
