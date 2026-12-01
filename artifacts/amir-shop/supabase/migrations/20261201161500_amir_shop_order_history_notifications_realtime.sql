-- Amir Shop: durable order history, customer notifications, and scoped realtime.
-- Additive migration: preserves existing rows and checkout/payment behavior.

create table if not exists public.order_status_history (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  old_status text,
  new_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  change_source text not null default 'database',
  created_at timestamptz not null default now(),
  constraint order_status_history_source_check
    check (change_source in ('database','customer','admin','payment_review','system'))
);

create index if not exists order_status_history_order_created_idx
  on public.order_status_history (order_id, created_at desc);
create index if not exists order_status_history_user_created_idx
  on public.order_status_history (user_id, created_at desc);

alter table public.order_status_history enable row level security;

drop policy if exists "Customers and admins read permitted order history" on public.order_status_history;
create policy "Customers and admins read permitted order history"
  on public.order_status_history
  for select
  to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

revoke all on public.order_status_history from anon, authenticated;
grant select on public.order_status_history to authenticated;
revoke insert, update, delete on public.order_status_history from anon, authenticated;

drop policy if exists "Admins can manage notifications" on public.notifications;
drop policy if exists "Customers read own notifications" on public.notifications;
create policy "Customers and admins read notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Admins insert notifications"
  on public.notifications for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admins update notifications"
  on public.notifications for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete notifications"
  on public.notifications for delete to authenticated
  using ((select private.is_admin()));

create index if not exists notifications_user_created_unread_idx
  on public.notifications (user_id, created_at desc) where is_read = false;

create or replace function private.record_order_status_event()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, private, auth
as $$
declare v_source text;
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history
      (order_id, user_id, old_status, new_status, changed_by, change_source)
    values (new.id, new.user_id, null, new.status, auth.uid(), 'system');
    return new;
  end if;

  if new.status is distinct from old.status then
    v_source := case
      when auth.uid() is null then 'system'
      when (select private.is_admin()) then 'admin'
      else 'customer'
    end;
    insert into public.order_status_history
      (order_id, user_id, old_status, new_status, changed_by, change_source)
    values (new.id, new.user_id, old.status, new.status, auth.uid(), v_source);

    if new.user_id is not null then
      insert into public.notifications (user_id, title, message, is_read)
      values (new.user_id, 'تحديث حالة الطلب',
        'تم تحديث حالة طلبك إلى: ' || new.status, false);
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.record_order_status_event() from public, anon, authenticated;
drop trigger if exists trg_record_order_status_event on public.orders;
create trigger trg_record_order_status_event
  after insert or update of status on public.orders
  for each row execute function private.record_order_status_event();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='notifications') then
      alter publication supabase_realtime add table public.notifications;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='order_status_history') then
      alter publication supabase_realtime add table public.order_status_history;
    end if;
  end if;
end;
$$;
