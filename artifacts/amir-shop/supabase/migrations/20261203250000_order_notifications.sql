-- Durable, idempotent in-app notifications for order and payment events.
-- Customer notifications are private to their owner; admin alerts use audience='admin'.

alter table public.notifications
  add column if not exists audience text,
  add column if not exists kind text,
  add column if not exists order_id bigint references public.orders(id) on delete set null,
  add column if not exists event_key text;

update public.notifications
   set audience = case when user_id is null then 'admin' else 'customer' end
 where audience is null;

update public.notifications
   set kind = 'general'
 where kind is null;

alter table public.notifications
  alter column audience set default 'customer',
  alter column audience set not null,
  alter column kind set default 'general',
  alter column kind set not null;

alter table public.notifications
  add constraint notifications_audience_check
    check (audience in ('customer', 'admin')),
  add constraint notifications_kind_check
    check (kind in (
      'general',
      'new_order',
      'payment_submitted',
      'order_paid',
      'order_processing',
      'order_completed',
      'order_rejected',
      'order_cancelled'
    )),
  add constraint notifications_recipient_check
    check (
      (audience = 'customer' and user_id is not null)
      or (audience = 'admin' and user_id is null)
    );

create unique index if not exists notifications_event_key_uidx
  on public.notifications (event_key)
  where event_key is not null;

create index if not exists notifications_customer_inbox_idx
  on public.notifications (user_id, created_at desc)
  where audience = 'customer';

create index if not exists notifications_admin_inbox_idx
  on public.notifications (created_at desc)
  where audience = 'admin';

-- The trigger runs with the table owner's privileges, but only emits fixed,
-- database-derived messages and never accepts client-provided notification text.
create or replace function public.emit_order_notification()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $order_notification$
declare
  v_kind text;
  v_title text;
  v_message text;
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (
      user_id, audience, kind, order_id, event_key, title, message
    ) values (
      null, 'admin', 'new_order', new.id,
      'admin:new-order:' || new.id::text,
      'طلب جديد',
      'وصل طلب جديد رقم #' || new.id::text || ' ويحتاج إلى المراجعة.'
    )
    on conflict (event_key) where event_key is not null do nothing;
    return new;
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  v_kind := case new.status
    when 'paid' then 'order_paid'
    when 'processing' then 'order_processing'
    when 'completed' then 'order_completed'
    when 'rejected' then 'order_rejected'
    when 'cancelled' then 'order_cancelled'
    else null
  end;

  if v_kind is null then
    return new;
  end if;

  v_title := case new.status
    when 'paid' then 'تم تأكيد الدفع'
    when 'processing' then 'طلبك قيد التنفيذ'
    when 'completed' then 'اكتمل طلبك'
    when 'rejected' then 'تم رفض الطلب'
    when 'cancelled' then 'تم إلغاء الطلب'
  end;

  v_message := case new.status
    when 'paid' then 'تم تأكيد الدفع للطلب رقم #' || new.id::text || '.'
    when 'processing' then 'بدأ تنفيذ الطلب رقم #' || new.id::text || '.'
    when 'completed' then 'اكتمل تنفيذ الطلب رقم #' || new.id::text || '. يمكنك مراجعة تفاصيل التسليم.'
    when 'rejected' then 'تعذّر قبول الطلب رقم #' || new.id::text || '. راجع تفاصيل الطلب أو تواصل مع الدعم.'
    when 'cancelled' then 'تم إلغاء الطلب رقم #' || new.id::text || '.'
  end;

  insert into public.notifications (
    user_id, audience, kind, order_id, event_key, title, message
  ) values (
    new.user_id, 'customer', v_kind, new.id,
    'customer:order:' || new.id::text || ':' || new.status,
    v_title, v_message
  )
  on conflict (event_key) where event_key is not null do nothing;

  return new;
end;
$order_notification$;

revoke all on function public.emit_order_notification() from public, anon, authenticated;

drop trigger if exists emit_order_notification on public.orders;
create trigger emit_order_notification
after insert or update of status on public.orders
for each row execute function public.emit_order_notification();

create or replace function public.emit_payment_submitted_notification()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $payment_notification$
begin
  insert into public.notifications (
    user_id, audience, kind, order_id, event_key, title, message
  ) values (
    null, 'admin', 'payment_submitted', new.order_id,
    'admin:payment-proof:' || new.id::text,
    'إثبات دفع جديد',
    'تم استلام إثبات دفع للطلب رقم #' || new.order_id::text || ' ويحتاج إلى المراجعة.'
  )
  on conflict (event_key) where event_key is not null do nothing;

  return new;
end;
$payment_notification$;

revoke all on function public.emit_payment_submitted_notification() from public, anon, authenticated;

drop trigger if exists emit_payment_submitted_notification on public.payment_proofs;
create trigger emit_payment_submitted_notification
after insert on public.payment_proofs
for each row execute function public.emit_payment_submitted_notification();

-- Customers cannot update notification rows directly. This narrowly scoped RPC
-- changes only is_read and only for the authenticated owner's customer inbox.
create or replace function public.mark_notification_read(p_notification_id bigint)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $mark_notification_read$
declare
  v_updated integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;

  update public.notifications
     set is_read = true
   where id = p_notification_id
     and audience = 'customer'
     and user_id = auth.uid();

  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$mark_notification_read$;

revoke all on function public.mark_notification_read(bigint) from public, anon;
grant execute on function public.mark_notification_read(bigint) to authenticated;

-- Replace the earlier generic notification side effect while preserving
-- append-only order history. The new emit_order_notification trigger above is
-- now the single source of customer-facing order status notifications.
create or replace function private.record_order_status_event()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private, auth
as $function$
declare
  v_source text;
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history
      (order_id, user_id, old_status, new_status, changed_by, change_source)
    values
      (new.id, new.user_id, null, new.status, auth.uid(), 'system');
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
    values
      (new.id, new.user_id, old.status, new.status, auth.uid(), v_source);
  end if;

  return new;
end;
$function$;

comment on column public.notifications.event_key is
  'Unique idempotency key for database-generated order and payment notifications.';
comment on column public.notifications.audience is
  'customer notifications are owner-scoped; admin notifications are visible only through the existing admin RLS policy.';
