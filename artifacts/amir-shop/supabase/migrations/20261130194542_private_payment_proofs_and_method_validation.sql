-- Keep customer payment evidence private and accept proofs only for configured methods.
-- This migration changes storage configuration, not existing object contents.

update storage.buckets
   set public = false,
       file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg','image/png','image/webp']::text[]
 where id = 'payment-proofs';

create or replace function public.validate_payment_proof_payment_method()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if not exists (
    select 1
      from public.payment_methods pm
      join public.payment_accounts pa
        on pa.payment_method_id = pm.id
     where pm.id = new.payment_method_id
       and pm.active is true
       and pa.is_active is true
  ) then
    raise exception 'Selected payment method has no active receiving account';
  end if;

  return new;
end;
$$;

revoke all on function public.validate_payment_proof_payment_method() from public, anon, authenticated;

drop trigger if exists validate_payment_proof_payment_method on public.payment_proofs;
create trigger validate_payment_proof_payment_method
before insert on public.payment_proofs
for each row execute function public.validate_payment_proof_payment_method();
