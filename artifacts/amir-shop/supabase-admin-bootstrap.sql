-- One-time first-admin bootstrap. Hash only; plaintext token is delivered separately.
begin;
create table if not exists public.admin_bootstrap_tokens (
  token_hash text primary key,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.admin_bootstrap_tokens enable row level security;
revoke all on public.admin_bootstrap_tokens from anon, authenticated;
insert into public.admin_bootstrap_tokens(token_hash,used)
values ('4710ac8f8d601f21a261b60c6b7337628db175b4b1cdb8d48b4b5f621dcffb06',false)
on conflict(token_hash) do nothing;
create or replace function public.bootstrap_first_admin(p_token text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_hash text;
begin
  if v_uid is null then raise exception 'Sign in before bootstrapping admin access'; end if;
  if exists (select 1 from public.profiles p where p.is_admin = true or p.role = 'admin') then
    raise exception 'Admin already configured; bootstrap is disabled';
  end if;
  if p_token is null or length(p_token) < 40 then raise exception 'Invalid bootstrap token'; end if;
  v_hash := encode(extensions.digest(p_token,'sha256'),'hex');
  update public.admin_bootstrap_tokens set used=true where token_hash=v_hash and used=false and created_at > now() - interval '24 hours';
  if not found then raise exception 'Invalid, expired, or already used bootstrap token'; end if;
  insert into public.profiles(user_id,is_admin,role) values(v_uid,true,'admin')
  on conflict(user_id) do update set is_admin=true,role='admin',updated_at=now();
  return true;
end;
$$;
revoke all on function public.bootstrap_first_admin(text) from public, anon;
grant execute on function public.bootstrap_first_admin(text) to authenticated;
commit;
