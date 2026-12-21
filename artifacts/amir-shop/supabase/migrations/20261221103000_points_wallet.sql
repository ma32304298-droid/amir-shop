-- Points wallet, ready to activate with automatic top-up.
-- The feature flag row starts disabled: credit/debit RPCs refuse while
-- disabled, so no real points can move until the owner activates it.
-- 1 point = 1 MRU of store credit by design (pricing stays USD x 50 MRU).

create table if not exists public.store_feature_flags (
  key text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.store_feature_flags (key, enabled)
values ('points_wallet', false)
on conflict (key) do nothing;

alter table public.store_feature_flags enable row level security;
revoke all on public.store_feature_flags from anon, authenticated;
grant select on public.store_feature_flags to authenticated;

drop policy if exists "members read feature flags" on public.store_feature_flags;
create policy "members read feature flags"
  on public.store_feature_flags for select to authenticated using (true);

create table if not exists public.points_accounts (
  id bigint generated always as identity primary key,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  balance_points bigint not null default 0 check (balance_points >= 0),
  status text not null default 'active' check (status in ('active', 'frozen')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.points_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('topup', 'spend', 'refund', 'adjustment', 'expiry')),
  direction text not null check (direction in ('credit', 'debit')),
  amount_points bigint not null check (amount_points > 0),
  balance_after_points bigint not null check (balance_after_points >= 0),
  reference text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists points_transactions_user_created_idx
  on public.points_transactions (user_id, created_at desc);

create or replace function public.prevent_points_transaction_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $points_immutable$
begin
  raise exception 'Points transactions are immutable';
end;
$points_immutable$;

revoke all on function public.prevent_points_transaction_mutation() from public, anon, authenticated;

drop trigger if exists prevent_points_transaction_mutation on public.points_transactions;
create trigger prevent_points_transaction_mutation
before update or delete on public.points_transactions
for each row execute function public.prevent_points_transaction_mutation();

alter table public.points_accounts enable row level security;
alter table public.points_transactions enable row level security;

revoke all on public.points_accounts from anon, authenticated;
revoke all on public.points_transactions from anon, authenticated;
grant select on public.points_accounts to authenticated;
grant select on public.points_transactions to authenticated;

drop policy if exists "own points account" on public.points_accounts;
create policy "own points account"
  on public.points_accounts for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "own points transactions" on public.points_transactions;
create policy "own points transactions"
  on public.points_transactions for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.points_wallet_enabled()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select enabled from public.store_feature_flags where key = 'points_wallet'), false);
$$;

revoke all on function public.points_wallet_enabled() from public, anon;
grant execute on function public.points_wallet_enabled() to authenticated;

-- Credit points (top-up purchase / refund / admin adjustment).
-- Server/admin path only: authenticated customers cannot call it directly
-- for themselves; the checkout/admin flow calls it after verified payment.
create or replace function public.credit_points(
  p_user_id uuid,
  p_amount_points bigint,
  p_reference text,
  p_description text default '',
  p_kind text default 'topup'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance bigint;
  v_existing public.points_transactions%rowtype;
begin
  if not public.points_wallet_enabled() then
    raise exception 'Points wallet is not activated yet';
  end if;
  if p_amount_points is null or p_amount_points <= 0 then
    raise exception 'Points amount must be positive';
  end if;
  if p_reference is null or btrim(p_reference) = '' then
    raise exception 'Points reference is required';
  end if;
  if p_kind not in ('topup', 'refund', 'adjustment') then
    raise exception 'Invalid points credit kind';
  end if;

  select * into v_existing from public.points_transactions where reference = p_reference;
  if found then
    return jsonb_build_object('id', v_existing.id, 'balance_points', v_existing.balance_after_points, 'idempotent', true);
  end if;

  insert into public.points_accounts (user_id) values (p_user_id)
  on conflict (user_id) do nothing;

  update public.points_accounts
     set balance_points = balance_points + p_amount_points,
         updated_at = now()
   where user_id = p_user_id and status = 'active'
  returning balance_points into v_balance;

  if v_balance is null then
    raise exception 'Points account is frozen';
  end if;

  insert into public.points_transactions
    (user_id, kind, direction, amount_points, balance_after_points, reference, description)
  values
    (p_user_id, p_kind, 'credit', p_amount_points, v_balance, p_reference, coalesce(p_description, ''));

  return jsonb_build_object('balance_points', v_balance, 'idempotent', false);
end;
$$;

revoke all on function public.credit_points(uuid, bigint, text, text, text) from public, anon, authenticated;

-- Debit points to pay for a top-up order. Atomic: row lock via UPDATE
-- with a balance guard, so the balance can never go negative, and the
-- unique reference makes retries idempotent.
create or replace function public.debit_points_for_order(
  p_user_id uuid,
  p_amount_points bigint,
  p_reference text,
  p_description text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance bigint;
  v_existing public.points_transactions%rowtype;
begin
  if not public.points_wallet_enabled() then
    raise exception 'Points wallet is not activated yet';
  end if;
  if p_amount_points is null or p_amount_points <= 0 then
    raise exception 'Points amount must be positive';
  end if;
  if p_reference is null or btrim(p_reference) = '' then
    raise exception 'Points reference is required';
  end if;

  select * into v_existing from public.points_transactions where reference = p_reference;
  if found then
    return jsonb_build_object('id', v_existing.id, 'balance_points', v_existing.balance_after_points, 'idempotent', true);
  end if;

  update public.points_accounts
     set balance_points = balance_points - p_amount_points,
         updated_at = now()
   where user_id = p_user_id
     and status = 'active'
     and balance_points >= p_amount_points
  returning balance_points into v_balance;

  if v_balance is null then
    raise exception 'Insufficient points balance';
  end if;

  insert into public.points_transactions
    (user_id, kind, direction, amount_points, balance_after_points, reference, description)
  values
    (p_user_id, 'spend', 'debit', p_amount_points, v_balance, p_reference, coalesce(p_description, ''));

  return jsonb_build_object('balance_points', v_balance, 'idempotent', false);
end;
$$;

revoke all on function public.debit_points_for_order(uuid, bigint, text, text) from public, anon, authenticated;
