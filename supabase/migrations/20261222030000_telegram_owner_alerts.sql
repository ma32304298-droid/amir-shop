-- Amir Shop — Telegram owner alerts (applied 2026-12-22 via Management API).
-- NOTE: the webhook_secret value is intentionally NOT in this file; it was
-- generated at apply time, stored in private.telegram_alert_config and as
-- the WEBHOOK_SECRET Edge Function secret. Bot token/chat id are saved once
-- through the function's ?setup=1 endpoint, never in code or chat.

create schema if not exists private;
create extension if not exists pg_net;

create table if not exists private.telegram_alert_config (
  id int primary key check (id = 1),
  bot_token text,
  owner_chat_id text,
  webhook_secret text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table private.telegram_alert_config enable row level security;
revoke all on private.telegram_alert_config from public, anon, authenticated;
grant all on private.telegram_alert_config to service_role;

-- Row id=1 is seeded at apply time with webhook_secret only.

create or replace function public.telegram_alert_config_get()
returns table (bot_token text, owner_chat_id text)
language sql security definer set search_path = ''
as $$
  select c.bot_token, c.owner_chat_id
  from private.telegram_alert_config c
  where c.id = 1 and c.bot_token is not null and c.owner_chat_id is not null;
$$;
revoke all on function public.telegram_alert_config_get() from public, anon, authenticated;
grant execute on function public.telegram_alert_config_get() to service_role;

create or replace function public.telegram_alert_config_setup(p_bot_token text, p_owner_chat_id text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare n int;
begin
  insert into private.telegram_alert_config (id, bot_token, owner_chat_id)
  values (1, p_bot_token, p_owner_chat_id)
  on conflict (id) do update
    set bot_token = excluded.bot_token,
        owner_chat_id = excluded.owner_chat_id,
        updated_at = now()
    where private.telegram_alert_config.bot_token is null;
  get diagnostics n = row_count;
  return n > 0;
end;
$$;
revoke all on function public.telegram_alert_config_setup(text, text) from public, anon, authenticated;
grant execute on function public.telegram_alert_config_setup(text, text) to service_role;

create or replace function private.notify_owner_telegram()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_secret text;
  v_payload jsonb;
begin
  select c.webhook_secret into v_secret
  from private.telegram_alert_config c where c.id = 1;
  if v_secret is null then
    return new;
  end if;
  v_payload := jsonb_build_object(
    'type', tg_op,
    'table', tg_table_name,
    'schema', tg_table_schema,
    'record', to_jsonb(new),
    'old_record', null
  );
  perform net.http_post(
    url := 'https://tzgahaybykspmmieaxpa.supabase.co/functions/v1/notify-owner-telegram',
    body := v_payload,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', v_secret
    ),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;
revoke all on function private.notify_owner_telegram() from public, anon, authenticated;

drop trigger if exists trg_notify_owner_telegram_orders on public.orders;
create trigger trg_notify_owner_telegram_orders
  after insert on public.orders
  for each row execute function private.notify_owner_telegram();

drop trigger if exists trg_notify_owner_telegram_payment_proofs on public.payment_proofs;
create trigger trg_notify_owner_telegram_payment_proofs
  after insert on public.payment_proofs
  for each row execute function private.notify_owner_telegram();
