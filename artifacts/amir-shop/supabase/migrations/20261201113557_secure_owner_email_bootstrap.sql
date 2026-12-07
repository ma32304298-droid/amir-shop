-- First-admin bootstrap is bound to one verified owner identity.
create schema if not exists private;

create or replace function private.bootstrap_first_admin()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Sign in before owner setup';
  end if;

  perform pg_advisory_xact_lock(hashtext('amir_shop_first_admin_bootstrap'));

  select lower(u.email)
    into v_email
    from auth.users u
   where u.id = v_uid
     and u.email_confirmed_at is not null;

  if v_email is distinct from 'ma31542704@gmail.com' then
    raise exception 'Only the verified owner email can complete first-admin setup';
  end if;

  if exists (
    select 1 from public.profiles p
     where coalesce(p.is_admin, false) = true or p.role = 'admin'
  ) then
    raise exception 'Admin already configured; owner setup is permanently closed';
  end if;

  insert into public.profiles(user_id, is_admin, role)
  values (v_uid, true, 'admin')
  on conflict (user_id) do update
    set is_admin = true, role = 'admin', updated_at = now();

  delete from public.admin_bootstrap_tokens;
  return true;
end;
$function$;

revoke all on function private.bootstrap_first_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.bootstrap_first_admin() to authenticated;

drop function if exists public.bootstrap_first_admin(text);

create or replace function public.bootstrap_first_admin()
returns boolean
language sql
security invoker
set search_path = ''
as $function$
  select private.bootstrap_first_admin();
$function$;

revoke all on function public.bootstrap_first_admin() from public, anon;
grant execute on function public.bootstrap_first_admin() to authenticated;
