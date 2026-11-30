-- Keep order workflow state in sync with manual payment-proof decisions.
-- Approval/rejection and the corresponding order transition commit atomically.
create or replace function public.sync_order_status_after_payment_proof_review()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_order_status text;
  v_rows integer;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  if new.status not in ('approved', 'rejected') then
    return new;
  end if;
  select o.status into v_order_status
    from public.orders o where o.id = new.order_id;
  if v_order_status is null then
    raise exception 'The related order is not accessible for this review';
  end if;
  if v_order_status = 'pending' then
    update public.orders
       set status = case when new.status = 'approved' then 'paid' else 'rejected' end,
           updated_at = now()
     where id = new.order_id and status = 'pending';
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'Could not synchronize the reviewed payment with its order';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.sync_order_status_after_payment_proof_review() from public, anon, authenticated;
drop trigger if exists sync_order_status_after_payment_proof_review on public.payment_proofs;
create trigger sync_order_status_after_payment_proof_review
after update of status on public.payment_proofs
for each row execute function public.sync_order_status_after_payment_proof_review();
