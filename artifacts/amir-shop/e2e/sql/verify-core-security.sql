\set ON_ERROR_STOP on
do $$
begin
  if has_column_privilege('authenticated', 'public.profiles', 'is_admin', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'is_banned', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'ban_reason', 'UPDATE') then
    raise exception 'Authenticated users must not update privileged profile columns';
  end if;
  if has_column_privilege('anon', 'public.profiles', 'is_admin', 'UPDATE')
     or has_column_privilege('anon', 'public.profiles', 'role', 'UPDATE') then
    raise exception 'Anonymous users must not update profile columns';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.profiles', 'phone', 'UPDATE') then
    raise exception 'Safe self-service profile columns should remain updateable';
  end if;
  if has_column_privilege('anon', 'public.payment_methods', 'account_info', 'SELECT')
     or has_column_privilege('authenticated', 'public.payment_methods', 'account_info', 'SELECT') then
    raise exception 'Legacy payment method account_info must not be exposed to public/authenticated readers';
  end if;
  if not has_column_privilege('anon', 'public.payment_methods', 'code', 'SELECT')
     or not has_column_privilege('authenticated', 'public.payment_methods', 'name', 'SELECT') then
    raise exception 'Public payment method labels and codes should remain readable';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.orders'::regclass)
     or not (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass)
     or not (select relrowsecurity from pg_class where oid = 'public.payment_proofs'::regclass) then
    raise exception 'Core customer/order/payment tables must have RLS enabled';
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.orders'::regclass
      and conname = 'orders_status_check'
      and pg_get_constraintdef(oid) like '%rejected%'
  ) then
    raise exception 'Order status constraint must allow rejected proof/order state';
  end if;
  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'auth.users'::regclass
      and tgname = 'on_auth_user_created'
      and not tgisinternal
  ) then
    raise exception 'New auth users must get a default non-admin profile';
  end if;
  if not exists (select 1 from storage.buckets where id = 'payment-proofs' and public is false) then
    raise exception 'Payment proof storage must be private';
  end if;
  if exists (select 1 from public.packages where price_usd > 0) then
    raise exception 'Fresh baseline must not seed unverified package prices';
  end if;
end;
$$;
