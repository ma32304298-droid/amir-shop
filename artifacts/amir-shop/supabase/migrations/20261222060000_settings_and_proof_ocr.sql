-- Rich account settings + payment-proof OCR/antifraud (2026-12-22).
-- Additive only. Nothing here auto-approves a payment.

-- ── Profile settings (global top-up store catalog) ──────────────────────
alter table public.profiles
  add column if not exists whatsapp text,
  add column if not exists avatar_url text,
  add column if not exists notify_offers boolean not null default true,
  add column if not exists notify_whatsapp boolean not null default false,
  add column if not exists notify_telegram boolean not null default false,
  add column if not exists preferred_currency text not null default 'MRU'
    check (preferred_currency in ('MRU', 'USD')),
  add column if not exists reduce_motion boolean not null default false,
  add column if not exists preferred_payment_method text
    check (preferred_payment_method is null or preferred_payment_method in ('bankily', 'masrivi', 'sedad', 'binance'));

revoke update on public.profiles from public, anon, authenticated;
grant update (
  display_name, phone, whatsapp, avatar_url,
  notify_order_updates, notify_offers, notify_whatsapp, notify_telegram,
  preferred_language, preferred_currency, reduce_motion, preferred_payment_method
) on public.profiles to authenticated;

-- ── Saved game IDs (one-tap checkout like Codashop/UniPin) ─────────────
create table if not exists public.saved_game_ids (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  game_label text not null check (char_length(game_label) between 1 and 60),
  player_id text not null check (char_length(player_id) between 1 and 80),
  note text check (note is null or char_length(note) <= 80),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, game_label, player_id)
);

alter table public.saved_game_ids enable row level security;

drop policy if exists saved_game_ids_owner_all on public.saved_game_ids;
create policy saved_game_ids_owner_all
  on public.saved_game_ids
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create index if not exists saved_game_ids_user_idx
  on public.saved_game_ids (user_id, created_at desc);

-- ── Payment-proof OCR + antifraud columns ───────────────────────────────
alter table public.payment_proofs
  add column if not exists ocr_bank text,
  add column if not exists ocr_amount numeric,
  add column if not exists ocr_reference text,
  add column if not exists ocr_date date,
  add column if not exists ocr_confidence integer,
  add column if not exists perceptual_hash text,
  add column if not exists risk_level text
    check (risk_level is null or risk_level in ('low', 'medium', 'high'));

create index if not exists payment_proofs_perceptual_hash_idx
  on public.payment_proofs (perceptual_hash) where perceptual_hash is not null;

-- Duplicate check across OTHER orders without exposing other customers'
-- proofs: returns booleans only. Hamming distance for dHash is computed
-- in SQL over the 16-hex-char hash (<=6 bits = near-identical image).
create or replace function public.check_proof_duplicate(
  p_file_hash text,
  p_perceptual_hash text,
  p_reference text,
  p_exclude_order_id bigint
)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'duplicate_file', exists (
      select 1 from public.payment_proofs
      where p_file_hash is not null and file_hash = p_file_hash
        and order_id is distinct from p_exclude_order_id
    ),
    'duplicate_reference', exists (
      select 1 from public.payment_proofs
      where p_reference is not null and p_reference <> ''
        and upper(regexp_replace(coalesce(reference_id, ''), '[\s-]', '', 'g')) = upper(regexp_replace(p_reference, '[\s-]', '', 'g'))
        and order_id is distinct from p_exclude_order_id
    ),
    'duplicate_image', exists (
      select 1 from public.payment_proofs pp
      where p_perceptual_hash is not null and pp.perceptual_hash is not null
        and pp.order_id is distinct from p_exclude_order_id
        and (
          select coalesce(sum(bit_count((('x' || substr(pp.perceptual_hash, i, 1))::bit(4)::int
            # ('x' || substr(p_perceptual_hash, i, 1))::bit(4)::int)::bit(32))), 64)
          from generate_series(1, 16) as i
        ) <= 6
    )
  );
$$;

revoke all on function public.check_proof_duplicate(text, text, text, bigint) from public, anon;
grant execute on function public.check_proof_duplicate(text, text, text, bigint) to authenticated;

-- ── Avatar storage (owner writes own folder, public read) ──────────────
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists avatars_owner_write on storage.objects;
create policy avatars_owner_write
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists avatars_owner_update on storage.objects;
create policy avatars_owner_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists avatars_owner_delete on storage.objects;
create policy avatars_owner_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
