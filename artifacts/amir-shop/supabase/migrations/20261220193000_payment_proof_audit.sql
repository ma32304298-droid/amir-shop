-- Payment-proof audit (Mauritanian banks) + future phone-notification inbox.
-- Additive only. Audit data supports admin review; nothing auto-approves.

alter table public.payment_proofs
  add column if not exists declared_amount numeric,
  add column if not exists transfer_date date,
  add column if not exists detected_bank text,
  add column if not exists file_hash text,
  add column if not exists audit_flags jsonb not null default '[]'::jsonb,
  add column if not exists audit_score integer;

create index if not exists payment_proofs_file_hash_idx
  on public.payment_proofs (file_hash) where file_hash is not null;
create index if not exists payment_proofs_reference_idx
  on public.payment_proofs (reference_id) where reference_id is not null;
create index if not exists payment_proofs_status_created_idx
  on public.payment_proofs (status, created_at desc);

-- Inbox for payment notifications arriving on the owner's phone.
-- Prepared interface only: rows are created by a future trusted server-side
-- reader (never directly by customers), matched against orders, and still
-- require manual admin approval before any order is marked paid.
create table if not exists public.payment_notifications (
  id bigint generated always as identity primary key,
  source text not null default 'manual_paste',
  bank text,
  amount numeric,
  reference_id text,
  raw_text text not null,
  matched_order_id bigint references public.orders (id) on delete set null,
  status text not null default 'unmatched'
    check (status in ('unmatched', 'matched', 'dismissed')),
  created_at timestamptz not null default now()
);

alter table public.payment_notifications enable row level security;

drop policy if exists payment_notifications_admin_all on public.payment_notifications;
create policy payment_notifications_admin_all
  on public.payment_notifications
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create index if not exists payment_notifications_status_created_idx
  on public.payment_notifications (status, created_at desc);
create index if not exists payment_notifications_reference_idx
  on public.payment_notifications (reference_id) where reference_id is not null;
