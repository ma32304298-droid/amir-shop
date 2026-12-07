-- Prevent authenticated customers from changing their own role or admin flags.
-- Keep ordinary self-service limited to display_name and phone. Admin pages in
-- this release do not mutate privileged profile fields; trusted service_role
-- operations remain unaffected.

revoke update on public.profiles from public, anon, authenticated;
grant update (display_name, phone) on public.profiles to authenticated;

comment on table public.profiles is
  'Customer profile. Authenticated self-service UPDATE is limited to display_name and phone; admin/role/ban fields are not client-writable.';
