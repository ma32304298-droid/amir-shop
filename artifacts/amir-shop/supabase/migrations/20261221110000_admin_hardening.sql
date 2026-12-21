-- Admin hardening: banned admins lose admin rights, audit log becomes
-- append-only for admins, ban/unban and audit writes go through
-- security-definer RPCs that verify the caller is a non-banned admin.
-- No data is deleted by this migration.

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.profiles p
     where p.user_id = (select auth.uid())
       and p.is_admin is true
       and coalesce(p.is_banned, false) is false
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Audit log: admins may read and append, never edit or delete entries.
drop policy if exists "Admins manage audit logs" on public.audit_logs;
drop policy if exists "Admins read audit logs" on public.audit_logs;
drop policy if exists "Admins append audit logs" on public.audit_logs;
create policy "Admins read audit logs" on public.audit_logs
  for select to authenticated
  using ((select private.is_admin()));
create policy "Admins append audit logs" on public.audit_logs
  for insert to authenticated
  with check ((select private.is_admin()) and user_id = (select auth.uid()));
revoke update, delete on public.audit_logs from anon, authenticated;
revoke all on public.audit_logs from anon;

-- Coupons: admin-only already; add value sanity and remove anon access.
revoke all on public.coupons from anon;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'coupons_discount_sane') then
    alter table public.coupons add constraint coupons_discount_sane check (
      discount_value >= 0
      and (discount_type <> 'percent' or discount_value <= 100)
      and (max_uses is null or max_uses >= 0)
      and used_count >= 0
    );
  end if;
end $$;

-- Ban / unban a customer. Admin-only, cannot ban self or another admin,
-- writes an audit entry in the same transaction.
create or replace function public.admin_set_user_ban(
  target_user_id uuid,
  banned boolean,
  reason text default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  target_is_admin boolean;
begin
  if not private.is_admin() then
    raise exception 'admin only';
  end if;
  if target_user_id = (select auth.uid()) then
    raise exception 'cannot ban yourself';
  end if;
  select is_admin into target_is_admin
    from public.profiles where user_id = target_user_id;
  if target_is_admin is null then
    raise exception 'profile not found';
  end if;
  if target_is_admin and banned then
    raise exception 'cannot ban an admin';
  end if;
  update public.profiles
     set is_banned = banned,
         ban_reason = case when banned then nullif(trim(coalesce(reason, '')), '') else null end
   where user_id = target_user_id;
  insert into public.audit_logs(user_id, action, target_table, target_id, details)
  values ((select auth.uid()),
          case when banned then 'user_ban' else 'user_unban' end,
          'profiles', target_user_id::text,
          case when banned then coalesce(nullif(trim(coalesce(reason, '')), ''), 'no reason given') else 'ban lifted' end);
end;
$$;
revoke all on function public.admin_set_user_ban(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_user_ban(uuid, boolean, text) to authenticated;

-- Append an audit entry for an admin action (actor is always auth.uid()).
create or replace function public.admin_log_action(
  action_name text,
  target_table_name text default null,
  target_id_value text default null,
  details_text text default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if not private.is_admin() then
    raise exception 'admin only';
  end if;
  if coalesce(trim(action_name), '') = '' then
    raise exception 'action required';
  end if;
  insert into public.audit_logs(user_id, action, target_table, target_id, details)
  values ((select auth.uid()), left(trim(action_name), 120),
          left(target_table_name, 120), left(target_id_value, 200),
          left(details_text, 1000));
end;
$$;
revoke all on function public.admin_log_action(text, text, text, text) from public, anon;
grant execute on function public.admin_log_action(text, text, text, text) to authenticated;

comment on function public.admin_set_user_ban(uuid, boolean, text) is
  'Admin-only ban/unban with audit entry. Cannot ban self or admins.';
comment on function public.admin_log_action(text, text, text, text) is
  'Admin-only append to audit_logs; actor is auth.uid().';
