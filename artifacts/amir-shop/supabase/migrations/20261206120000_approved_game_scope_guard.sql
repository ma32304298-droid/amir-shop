-- Enforce the store owner's approved game scope at the database boundary.
-- Only PUBG Mobile, Free Fire, eFootball and FC Mobile may be active game brands.
-- Keep other game records inactive for staging/review; do not permit accidental activation.

create or replace function public.guard_amir_approved_game_scope()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $approved_game_scope$
declare
  v_brand text;
begin
  if tg_table_name = 'games' then
    if new.active is true
       and lower(btrim(coalesce(new.name, ''))) not in (
         'pubg mobile',
         'free fire',
         'efootball',
         'fc mobile',
         'ea fc mobile'
       ) then
      raise exception 'This game is outside Amir Shop approved game scope';
    end if;
    return new;
  end if;

  if new.active is true
     and new.category in ('game_topup', 'game_subscription') then
    v_brand := lower(btrim(coalesce(new.brand, '')));
    if v_brand not in (
      'pubg mobile',
      'free fire',
      'efootball',
      'fc mobile',
      'ea fc mobile'
    ) then
      raise exception 'This game product is outside Amir Shop approved game scope';
    end if;
  end if;

  return new;
end;
$approved_game_scope$;

revoke all on function public.guard_amir_approved_game_scope() from public, anon, authenticated;

drop trigger if exists guard_amir_approved_game_scope on public.games;
create trigger guard_amir_approved_game_scope
before insert or update of name, active on public.games
for each row execute function public.guard_amir_approved_game_scope();

drop trigger if exists guard_amir_approved_game_scope on public.catalog_products;
create trigger guard_amir_approved_game_scope
before insert or update of category, brand, active on public.catalog_products
for each row execute function public.guard_amir_approved_game_scope();

comment on function public.guard_amir_approved_game_scope() is
  'Database guard restricting active games and active game top-up/subscription products to the owner-approved PUBG Mobile, Free Fire, eFootball and FC Mobile brands.';
