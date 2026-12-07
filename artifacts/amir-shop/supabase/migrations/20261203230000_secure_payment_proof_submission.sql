-- Validate payment proofs at the database boundary, not only in the browser.
-- Customer uploads must be pending, belong to their own order, match the
-- server-calculated order total, and use a currently configured receiving method.

create or replace function public.guard_payment_proof_submission()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $payment_proof_guard$
declare
  v_order_user_id uuid;
  v_order_total numeric;
  v_method_configured boolean;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null then
      raise exception 'Authentication is required to submit a payment proof';
    end if;

    select o.user_id, o.total_amount
      into v_order_user_id, v_order_total
      from public.orders o
     where o.id = new.order_id
     for share;

    if not found or v_order_user_id is distinct from auth.uid() then
      raise exception 'Payment proof must belong to the authenticated user order';
    end if;

    if new.status is distinct from 'pending' then
      raise exception 'Customer-submitted payment proofs must start pending';
    end if;

    if new.amount is null or new.amount <= 0 or new.amount is distinct from v_order_total then
      raise exception 'Payment proof amount must match the server-calculated order total';
    end if;

    if new.proof_url is null
       or new.proof_url not like (auth.uid()::text || '/' || new.order_id::text || '/%') then
      raise exception 'Payment proof path must be inside the authenticated user order folder';
    end if;

    select exists (
      select 1
        from public.payment_methods pm
        join public.payment_accounts pa on pa.payment_method_id = pm.id
       where pm.id = new.payment_method_id
         and pm.active is true
         and pa.is_active is true
    ) into v_method_configured;

    if not v_method_configured then
      raise exception 'Selected payment method has no active receiving account';
    end if;

    if not exists (
      select 1
        from storage.objects so
       where so.bucket_id = 'payment-proofs'
         and so.name = new.proof_url
         and so.is_delete_marker is false
         and (so.owner_id = auth.uid()::text or so.owner = auth.uid())
         and lower(coalesce(so.metadata ->> 'mimetype', '')) in ('image/jpeg', 'image/png', 'image/webp')
    ) then
      raise exception 'Payment proof file must exist in the private bucket and belong to the authenticated user';
    end if;

    return new;
  end if;

  if new.order_id is distinct from old.order_id
     or new.payment_method_id is distinct from old.payment_method_id
     or new.amount is distinct from old.amount
     or new.proof_url is distinct from old.proof_url
     or new.reference_id is distinct from old.reference_id then
    raise exception 'Payment proof identity and submitted amount cannot be changed';
  end if;

  if not (select private.is_admin()) then
    raise exception 'Only an administrator may review a payment proof';
  end if;

  return new;
end;
$payment_proof_guard$;

revoke all on function public.guard_payment_proof_submission() from public, anon, authenticated;

drop trigger if exists guard_payment_proof_submission on public.payment_proofs;
create trigger guard_payment_proof_submission
before insert or update on public.payment_proofs
for each row execute function public.guard_payment_proof_submission();

-- Restrict public product image uploads to common raster formats and a
-- reasonable size. Existing local SVG artwork is served from the app bundle.
update storage.buckets
   set file_size_limit = 10485760,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'product-images';
