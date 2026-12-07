-- payment_methods.account_info is a legacy field that may contain sensitive
-- receiving details. The storefront only needs the public method label/code/id
-- and active flag; receiving destinations are stored separately in payment_accounts.

revoke select on public.payment_methods from public, anon, authenticated;
grant select (id, code, name, active) on public.payment_methods to anon, authenticated;

comment on column public.payment_methods.account_info is
  'Legacy private field; not exposed through public/authenticated SELECT. Use payment_accounts for explicitly active receiving destinations.';
